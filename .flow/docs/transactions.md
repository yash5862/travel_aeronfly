# Transactions

## Contents

Read when multiple database operations must succeed or fail together.

- Making writes atomic
- Building all work off the transaction client
- Choosing isolation levels or savepoints
- Deferring side effects until commit
- Coordinating row locks or multi-connection work

## Recommended Defaults

- Default to the managed form `db.transaction(async (trx) => ...)`. Returns the callback's resolved value; rethrows the original error on rollback.
- Build every query, insert, update, delete, raw call, and model write off `trx`, never `db`. Queries issued through `db` inside the callback run outside the transaction and commit immediately.
- Pass `{ client: trx }` to model queries and finders (`Model.query({ client: trx })`, `Model.find(id, { client: trx })`, `findOrFail`, `findBy`) so reads see the transaction's uncommitted writes. Same option on DB queries: `db.query({ client: trx }).from(...)`.
- Rely on finder auto-attachment: a model loaded through `{ client: trx }` has `$trx` set, so subsequent writes stay in the transaction without a second call.
- Rely on relationship inheritance: `instance.related('rel').create(...)` / `save(...)` / `attach(...)` on a `$trx`-bound instance inherits the transaction automatically.
- Call `instance.useTransaction(trx)` for models constructed in code (not loaded from a trx-bound query) before the first save.
- Set `isolationLevel` only when the operation requires it. Per-engine quirks:
  - `'read uncommitted'` — PostgreSQL silently promotes to `read committed`.
  - `'read committed'` — PostgreSQL default.
  - `'snapshot'` — MSSQL only; requires `ALLOW_SNAPSHOT_ISOLATION ON`.
  - `'repeatable read'` — MySQL default; on PostgreSQL raises serialization failures the caller must retry.
  - `'serializable'` — strictest; on PostgreSQL uses SSI and raises serialization failures under contention.
  - SQLite ignores `isolationLevel` (file-level locking).
- On PostgreSQL `repeatable read` or `serializable`, catch serialization-failure errors and retry the whole transaction.
- Call `trx.transaction()` to create a savepoint inside an outer transaction. Same API; rolling back a savepoint leaves the outer transaction intact; shares the outer connection.
- Scope to a non-default connection with `db.connection(name).transaction(cb, options?)`. Use `Model.transaction(cb, options?)` when the operation is scoped to one model with `static connection` set.
- Register post-commit side effects (cache invalidation, job dispatch, webhook, mail) via `trx.after('commit', cb)` so a rollback never produces orphan side effects. Hooks run sequentially in registration order; errors thrown inside an `after('commit', ...)` hook are swallowed — handle them inside the hook.
- Register post-rollback handlers via `trx.after('rollback', cb)`.
- Issue row locks (`.forUpdate()`, `.forShare()`, `.skipLocked()`, `.noWait()`) through `trx`. Without a surrounding transaction the lock releases when the query resolves.

## Valid Alternatives

- Use the manual form (`const trx = await db.transaction(); ... trx.commit() / trx.rollback()`) when the transaction's lifetime spans multiple function boundaries or needs control flow the callback shape cannot express.
- Use savepoints (`trx.transaction()`) when part of a larger unit must roll back without aborting it.
- Use `trx.on('commit' | 'rollback', cb)` (synchronous EventEmitter channel) when an `after` hook's async semantics do not fit.

## Avoid By Default

- Do not use the manual form without a specific reason — managed form `db.transaction(...)`.
- Do not default to `serializable` isolation — raises retries under contention; use only when required.
- Do not fire side effects (mail, queue, cache, webhook) inline inside the callback — `trx.after('commit', cb)`.
- Do not pass `{ client: trx }` to finders when the instance was loaded through a trx-bound query — auto-attachment carries the transaction forward.
- Do not reuse a transaction client after commit or rollback — client is inert.
- Do not perform time-consuming work (outbound HTTP, file uploads, third-party API calls, long computations) inside the callback — long transactions hold pool slots and row locks. Move slow work outside, or to `trx.after('commit', cb)`. Flag this risk to the user when scoping work into a transaction.

## Invalid Patterns

- Do not omit `commit` or `rollback` on a manual transaction — connection stays held until the pool forcibly reclaims it.
- Do not issue queries through `db` inside a transaction callback — they run outside the transaction and commit immediately.
- Do not assume SQLite honors `isolationLevel` — it does not.
- Do not rely on `trx.after(...)` errors propagating after commit — swallowed; handle inside the hook.
- Do not call `trx.commit()` twice, or `commit` after `rollback` (or vice versa) — both throw.
- Do not hold a reference to `instance.$trx` after the transaction settles — resets to `undefined`.

## Recipes

### Cross-model atomic write

```ts title="app/controllers/accounts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Wallet from '#models/wallet'
import { createAccountValidator } from '#validators/account'

export default class AccountsController {
  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createAccountValidator)

    const user = await db.transaction(async (trx) => {
      const newUser = new User()
      newUser.email = payload.email
      newUser.useTransaction(trx)
      await newUser.save()

      await newUser.related('profile').create({ fullName: payload.fullName })

      const wallet = await Wallet.findByOrFail({ currency: 'USD' }, { client: trx })
      wallet.balance = wallet.balance + (payload.initialDeposit ?? 0)
      await wallet.save()

      return newUser
    })

    response.status(201)
    return serialize.withoutWrapping({ id: user.id })
  }
}
```

### Defer side effects until commit

```ts title="app/controllers/orders_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'
import queue from '@adonisjs/queue/services/queue'
import cache from '#services/cache'
import Order from '#models/order'
import { createOrderValidator } from '#validators/order'

export default class OrdersController {
  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createOrderValidator)

    const order = await db.transaction(async (trx) => {
      const newOrder = new Order()
      newOrder.useTransaction(trx)
      newOrder.merge(payload)
      await newOrder.save()

      trx.after('commit', async () => {
        await cache.invalidate([`customer:${newOrder.customerId}:orders`])
        await queue.dispatch('orders.index', { id: newOrder.id })
      })

      trx.after('rollback', () => {
        logger.warn({ customerId: newOrder.customerId }, 'order creation rolled back')
      })

      return newOrder
    })

    response.status(201)
    return serialize.withoutWrapping({ id: order.id })
  }
}
```

### Savepoint within a larger transaction

Each row runs in its own savepoint. A failed row rolls back only that row; the outer transaction keeps every successful row plus the error log rows.

```ts title="app/services/imports_service.ts"
import db from '@adonisjs/lucid/services/db'
import Product from '#models/product'

export default class ImportsService {
  async importBatch(rows: { sku: string; price: number }[]) {
    await db.transaction(async (trx) => {
      for (const row of rows) {
        const savepoint = await trx.transaction()

        try {
          const product = new Product()
          product.useTransaction(savepoint)
          product.merge(row)
          await product.save()

          await savepoint.commit()
        } catch (error) {
          await savepoint.rollback()
          await trx
            .table('import_errors')
            .insert({ sku: row.sku, error: String(error) })
        }
      }
    })
  }
}
```

### Transaction on a non-default connection

`Model.transaction(...)` routes to `static connection`; every query inside runs on that connection.

```ts title="app/models/analytics_event.ts"
import { AnalyticsEventSchema } from '#database/schema'

export default class AnalyticsEvent extends AnalyticsEventSchema {
  static connection = 'analytics'
}
```

```ts title="app/services/analytics_service.ts"
import AnalyticsEvent from '#models/analytics_event'

export default class AnalyticsService {
  async recordSignup(userId: number) {
    await AnalyticsEvent.transaction(async (trx) => {
      const event = new AnalyticsEvent()
      event.useTransaction(trx)
      event.merge({ userId, kind: 'signup' })
      await event.save()

      const counter = await AnalyticsEvent.findByOrFail(
        { kind: 'signup_counter' },
        { client: trx }
      )
      counter.total = counter.total + 1
      await counter.save()
    })
  }
}
```
