# Exception Handling: Inertia React

## Contents

Read when authoring a custom exception, customizing global exception flow, or shaping Inertia React error handling.

- Choosing global vs self-handled exception flow
- Customizing the app-wide exception handler
- Rendering status pages or redirect-based error flows
- Attaching report context and filtering reports
- Recognizing built-in framework exception behavior

## Recommended Defaults

- Custom exceptions extend `Exception` from `@adonisjs/core/exceptions`. Scaffold via `node ace make:exception <name>`.
- Set `static status` and `static code` on every custom exception.
- Implement `handle(error, ctx)` on every custom exception in this stack — the global handler does not flash + redirect for Inertia by default. Default path: flash under `'error'` and redirect back. See the recipe below for the exact shape.
- For exceptions with a dedicated error page, `handle()` calls `ctx.response.status(<code>)` then returns `ctx.inertia.render('errors/<name>', { ... })`. Page paths map to `inertia/pages/`.
- The global handler at `app/exceptions/handler.ts` extends `ExceptionHandler` from `@adonisjs/core/http`. Customize its `handle(error, ctx)` with `instanceof` checks for app-wide reshaping. Fall through to `super.handle(error, ctx)` for unmatched errors.
- Keep `debug = !app.inProduction` and `renderStatusPages = app.inProduction`. Status pages render in production; Youch debug pages remain in development.
- Configure status pages via `statusPages: Record<StatusPageRange, StatusPageRenderer>`. Use `inertia.render('errors/<name>', { error })` inside each renderer.
- Use the exception's `report(error, ctx)` for logging. Never write an HTTP response from `report()`.
- Use the global handler's `context(ctx)` for cross-request reporting metadata (request id, user id, ip).
- Filter expected client errors from reports via `ignoreStatuses: number[]` and `ignoreCodes: string[]`.
- Recognize the built-in self-handled exceptions — they bypass the global handler. Detect with `instanceof` against the package's `errors` export when the global handler must reshape one:
  - `errors.E_VALIDATION_ERROR` from `@vinejs/vine` (status 422) — redirects back; errors flashed and exposed through Inertia shared state.
  - `errors.E_AUTHORIZATION_FAILURE` from `@adonisjs/bouncer` (status 403) — redirects with flashed errors, or renders a status page when `renderStatusPages` is enabled.
  - `errors.E_UNAUTHORIZED_ACCESS` from `@adonisjs/auth` (status 401) — follows the auth guard's redirect target or flashes + redirects back.
  - `errors.E_INVALID_CREDENTIALS` from `@adonisjs/auth` (status 400) — flashes an error and redirects back.

## Valid Alternatives

- Render a dedicated error page from `handle()` via `ctx.inertia.render('errors/<name>', { error })` when the exception has its own page rather than flashing back.
- Define both `handle()` and `report()` on a custom exception when it owns its response shape and needs specific logging.
- Call `super.report(error, ctx)` first inside an overridden global-handler `report()` when the default logging should be preserved alongside custom reporting.

## Avoid By Default

- Do not omit `handle()` on a custom exception in this stack — implement it so the exception self-handles.
- Do not return JSON from a custom exception's `handle()` — flash + redirect, or render an Inertia error page.
- Do not wrap controller actions in `try`/`catch` to convert exceptions to responses — let `handle()` work.
- Do not throw `new Exception(message, { status, code })` ad hoc — author a typed custom exception class.
- Do not declare module-level pre-constructed exception constants — instantiate at the throw site.
- Do not perform HTTP responses from `report()` — logging only.
- Do not catch and rethrow an exception solely to attach context — use `context(ctx)`.

## Invalid Patterns

None.

## Recipes

### Generate a custom exception

```bash
node ace make:exception PaymentFailed
```

### Custom exception with flash + redirect back

```ts title="app/exceptions/payment_failed_exception.ts"
import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

export default class PaymentFailedException extends Exception {
  static status = 400
  static code = 'E_PAYMENT_FAILED'

  constructor(message = 'Unable to process the payment. Please try again') {
    super(message)
  }

  async handle(_error: this, ctx: HttpContext) {
    ctx.session.flash('error', this.message)
    return ctx.response.redirect().back()
  }
}
```

```ts title="app/controllers/payments_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import PaymentFailedException from '#exceptions/payment_failed_exception'
import { createPaymentValidator } from '#validators/payment'
import { chargeCard } from '#services/payments'

export default class PaymentsController {
  async store({ request, response, session }: HttpContext) {
    const payload = await request.validateUsing(createPaymentValidator)
    const charge = await chargeCard(payload)
    if (!charge.ok) {
      throw new PaymentFailedException()
    }

    session.flash('success', 'Payment processed')
    return response.redirect().toRoute('payments.index')
  }
}
```

### Custom exception that renders a dedicated error page

Use when the error has its own page rather than flashing back.

```ts title="app/exceptions/subscription_required_exception.ts"
import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

export default class SubscriptionRequiredException extends Exception {
  static status = 402
  static code = 'E_SUBSCRIPTION_REQUIRED'

  constructor(message = 'A subscription is required to access this feature') {
    super(message)
  }

  async handle(_error: this, ctx: HttpContext) {
    ctx.response.status(SubscriptionRequiredException.status)
    return ctx.inertia.render('errors/subscription_required', {
      message: this.message,
    })
  }
}
```

### Customize the global handler for a specific built-in error

Use global-handler customization when a category of errors needs uniform reshaping app-wide. Per-exception `handle()` covers one exception; global `handle()` covers many.

```ts title="app/exceptions/handler.ts"
import app from '@adonisjs/core/services/app'
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { errors as authErrors } from '@adonisjs/auth'

export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = !app.inProduction
  protected renderStatusPages = app.inProduction

  async handle(error: unknown, ctx: HttpContext) {
    if (error instanceof authErrors.E_INVALID_CREDENTIALS) {
      ctx.session.flash('error', 'Email or password is incorrect')
      return ctx.response.redirect().toRoute('login.show')
    }

    return super.handle(error, ctx)
  }
}
```

### Add `report()` to a custom exception

```ts title="app/exceptions/payment_failed_exception.ts"
import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

export default class PaymentFailedException extends Exception {
  static status = 400
  static code = 'E_PAYMENT_FAILED'

  async handle(_error: this, ctx: HttpContext) {
    ctx.session.flash('error', this.message)
    return ctx.response.redirect().back()
  }

  async report(_error: this, { logger, auth }: HttpContext) {
    logger.error(
      { userId: auth.user?.id },
      'Payment failed for user %s',
      auth.user?.id
    )
  }
}
```

### Add custom context to error reports

```ts title="app/exceptions/handler.ts"
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  protected context(ctx: HttpContext) {
    return {
      requestId: ctx.request.id(),
      userId: ctx.auth.user?.id,
      ip: ctx.request.ip(),
    }
  }
}
```

### Filter expected errors from reports

Errors matching either list are skipped by `report()` — keeps client-error noise out of monitoring services.

```ts title="app/exceptions/handler.ts"
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  protected ignoreStatuses = [400, 401, 403, 404, 422]
  protected ignoreCodes = ['E_VALIDATION_ERROR', 'E_INVALID_CREDENTIALS']
}
```

### Configure status pages with `inertia.render`

Page paths map to files inside `inertia/pages/`. Below expects `inertia/pages/errors/not_found.tsx` and `inertia/pages/errors/server_error.tsx`.

```ts title="app/exceptions/handler.ts"
import app from '@adonisjs/core/services/app'
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import type { StatusPageRange, StatusPageRenderer } from '@adonisjs/core/types/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = !app.inProduction
  protected renderStatusPages = app.inProduction

  protected statusPages: Record<StatusPageRange, StatusPageRenderer> = {
    '404': (error, { inertia }) => {
      return inertia.render('errors/not_found', { error })
    },
    '500..599': (error, { inertia }) => {
      return inertia.render('errors/server_error', { error })
    },
  }
}
```
