# Query Builder

## Contents

Read when a query goes beyond simple model finders.

- Choosing the right query surface
- Filtering, joining, grouping, and aggregating data
- Ordering, paginating, and branching queries
- Writing inserts, updates, deletes, and upserts
- Using transactions, row locks, and raw SQL when needed
- Inspecting and cloning queries

## Recommended Defaults

- Use `Model.query()` for any query whose rows map to a model — rows come back as typed model instances. Reach for `db.from(table)` (or `db.query()` without a table) only when the result genuinely cannot be a model instance (cross-table reports, admin scripts, joins projecting unrelated columns). The model query builder extends the DB query builder; every DB-builder method works on it.
- Use `db.table(table)` (or `db.insertQuery()` without a table) for inserts. Use `db.rawQuery(sql, bindings?)` for whole raw SQL statements and `db.raw(sql, bindings?)` for fragments embedded inside another builder method.
- Set an alias on a query with `.as('alias')` when the query is used as a subquery passed to `select`, `from`, or another builder method.
- Pick a `.select(...)` form by readability — column list (`.select('id', 'email')`), array (`.select(['id', 'email'])`), alias string (`'email as userEmail'`), alias object (`{ id: 'id', userEmail: 'email' }`), subquery (`db.from(...).as('alias')`), or raw fragment (`db.raw(...)`). Default is `SELECT *` when `.select(...)` is not called.
- Build `WHERE` clauses with the canonical family. Every helper has `and*`, `or*`, and `Not*` variants: `where(col, op?, value)` / `where(object)` / `where(cb)`, `whereColumn`, `whereLike` (case-sensitive), `whereILike` (case-insensitive — `ILIKE` on PG, `LIKE` on MSSQL, `LOWER(...)` elsewhere), `whereIn`, `whereNull`, `whereBetween`, `whereExists`, `whereRaw`, `whereJson`, `whereJsonPath`, `whereJsonSuperset`, `whereJsonSubset`, `wrapExisting()`. JSON helpers work on PostgreSQL and MySQL; SQLite falls back to textual emulation suitable only for simple comparisons.
- Use `wrapExisting()` when a base query already mixes `AND` and `OR` clauses and a follow-up `.where(...)` should AND against the entire wrapped group rather than the most recent `orWhere`.
- Use `.join(table, leftCol, op?, rightCol)` or `.join(table, cb)` for compound conditions. Variants: `innerJoin`, `leftJoin` / `leftOuterJoin`, `rightJoin` / `rightOuterJoin`, `fullOuterJoin`, `crossJoin`. Inside a join callback, use `clause.on`, `clause.onIn`, `clause.onNotIn`, `clause.onNull`, `clause.onNotNull`, `clause.onExists`, `clause.onNotExists`, `clause.onBetween`, `clause.onNotBetween`. Reach for `.joinRaw(...)` only for vendor-specific join syntax the builder cannot express.
- Group with `.groupBy(col | cols)` or `.groupByRaw(sql)`. Filter groups with the `having` family: `having`, `andHaving`, `orHaving`, `havingIn`, `havingNotIn`, `havingNull`, `havingNotNull`, `havingBetween`, `havingNotBetween`, `havingExists`, `havingNotExists`, `havingRaw`.
- Reach for aggregates with `count`, `countDistinct`, `min`, `max`, `sum`, `sumDistinct`, `avg`, `avgDistinct`, `distinct(col?)`, `distinctOn(col)` (PostgreSQL only). Pass an alias via the column string: `.count('* as total')`. Aggregate results come back as strings on MySQL and SQLite and as numbers on PostgreSQL — coerce at the edge.
- Order via `.orderBy(col, 'asc' | 'desc')`, `.orderBy([{ column, order }, ...])` for multi-column, or `.orderByRaw(sql)`. Slice via `.offset(n)` / `.limit(n)`, or `.forPage(page, perPage)` for non-model queries.
- Compose with `.union((q) => ...)` (default de-dupes; pass `true` or use `.unionAll(...)` to keep duplicates), `.intersect((q) => ...)` (PostgreSQL, MSSQL, SQLite), `.except((q) => ...)` (same dialects).
- Use CTEs via `.with(alias, (q) => ...)`, `.withRecursive(alias, (q) => ..., columnList?)` (PostgreSQL, MySQL 8+, SQLite 3.8+, MSSQL, Oracle), `.withMaterialized(alias, (q) => ...)` / `.withNotMaterialized(...)` (PostgreSQL planner hints). CTEs also work on the insert builder.
- Issue row locks through the transaction client (`trx`), not through `db`. Without a surrounding transaction the lock releases immediately. Locks: `.forUpdate()` (write lock), `.forShare()` (shared lock — `FOR SHARE` on PG, `LOCK IN SHARE MODE` on MySQL), `.skipLocked()` (skip rows another transaction has locked instead of blocking; PG 9.5+, MySQL 8+), `.noWait()` (fail immediately on lock contention; PG 9.5+, MySQL 8+).
- Run a query by `await`-ing the builder. Use `.first()` when zero rows is acceptable. Use `.firstOrFail()` in controllers when a missing row should surface as a 404 — throws `E_ROW_NOT_FOUND`.
- Inside a transaction, build every query off `trx`, never `db`.
- Branch with conditional builders: `.if(condition, cb, elseCb?)`, `.unless(condition, cb)`, `.match([cond, cb], ..., defaultCb?)`, `.ifDialect(name | names, cb)` / `.unlessDialect(...)`. Dialect names: `postgres`, `mysql`, `mysql2`, `mssql`, `sqlite3`, `better-sqlite3`, `libsql`, `oracledb`, `redshift`.
- For inserts: `.insert(object)` for a single row, `.multiInsert([objects])` for multi-row in one statement (different rows can include different keys; missing keys become `NULL`). `.returning(col | cols | '*')` reads back generated columns on PostgreSQL, MSSQL, Oracle, and SQLite 3.35+ via better-sqlite3 — MySQL silently ignores. Default return without `returning`: `[]` on PG/MSSQL/Oracle, `[insertId]` on MySQL/MariaDB, `[insertId]` on SQLite (better-sqlite3, 3.35+).
- For upserts, use `.onConflict(col | cols | no-args)` followed by `.ignore()` (`ON CONFLICT ... DO NOTHING`), `.merge()` (update every column from the insert payload), `.merge([cols])` (update listed columns only), or `.merge(object)` (set explicit values, including `db.raw('col + 1')` expressions). Supported on PostgreSQL, MySQL, MariaDB, SQLite.
- For updates and deletes: `.from(table).where(...).update(object | col, value)` and `.from(table).where(...).delete()` (alias `.del()`). Use `db.raw(...)` as an update value to compute from existing values: `update({ view_count: db.raw('view_count + 1') })`. Use `.increment(col, n?)` / `.decrement(col, n?)` for atomic counter updates. `.returning(...)` works on update and delete on PG/MSSQL/Oracle/SQLite 3.35+.
- Every `update`, `delete`, `increment`, and `decrement` requires a `where` clause — Lucid does not enforce one. Read-only mode guard: a query client obtained with `{ mode: 'read' }` throws on writes.
- For raw SQL, use `db.rawQuery(sql, bindings?)` for whole statements (driver-shaped result: PG returns `{ rows, ... }`, MySQL returns `[rows, fields]`, SQLite returns rows directly) and `db.raw(sql, bindings?)` for fragments. Always pass user input as bindings — never concatenate into the SQL string.
- Use positional bindings (`?` for value, `??` for identifier) or named bindings (`:name` for value, `:name:` for identifier). Inside a transaction, use `trx.rawQuery(...)` / `trx.raw(...)`.
- Wrap a raw fragment when used as a subquery via `db.raw(...).wrap('(', ')')` — the builder does not auto-wrap raw fragments.
- Inspect via `.toSQL()` (returns `{ sql, bindings }`), `.toSQL().toNative()` (insert builder; native placeholder syntax), `.toQuery()` (interpolated string for ad-hoc inspection only — quoting is lossy).
- Tag observability with `.comment('tag')` (emits `/* tag */` in the SQL; visible in slow-query logs) and `.reporterData({ key: value })` (attaches metadata to the `db:query` event payload).
- Use `.debug(true)` for per-query debugging without enabling connection-level debug. Use `.timeout(ms)` or `.timeout(ms, { cancel: true })` to abort after `ms` (cancels the underlying query on PG and MySQL when `cancel: true`).
- Use `.clone()` whenever a base query feeds more than one variant — follow-up modifiers otherwise mutate the shared builder.
- Target a non-default schema via `.withSchema(name)` (PostgreSQL, MSSQL).
- Drop to `.knexQuery()` only when Lucid genuinely does not expose the needed Knex method — the returned object is a Knex query, loses Lucid typing, and cannot be chained with further Lucid methods.
- Reach for `.pojo()` on a model query when model hydration adds meaningful overhead and hooks are not needed. `beforeFind` / `afterFind` / `beforeFetch` / `afterFetch` do not fire on `.pojo()` queries because hooks operate on model instances.
- Use `.sideload(obj, merge?)` for cross-tree propagation of request-scoped context (current user, tenant) to every returned instance and preloaded relative. Plain dependency injection covers single-transformer cases.
- Use `.rowTransformer((row) => { ... })` for per-query in-place decoration. Use a model hook instead when the transformation should apply to every load.
- Use `.preloadOnce(rel)` when the same relationship is preloaded by multiple call sites and you want to avoid re-querying.
- Use `.model` to access the originating model class inside generic helpers.

## Valid Alternatives

- Use `.pojo()` when model hydration adds measurable overhead and hooks are not needed.
- Use `.forPage(page, perPage)` for non-model queries where the paginator API is not needed.
- Use named bindings (`:name`, `:name:`) instead of positional (`?`, `??`) when a fragment repeats the same value or readability suffers from order-coupling.

## Avoid By Default

- Do not use `db.rawQuery(...)` when a builder method exists — raw loses dialect portability, identifier quoting, and result typing.
- Do not write SELECT-then-INSERT-or-UPDATE upserts — `.onConflict(...).merge(...)` or `.ignore()`.
- Do not call unscoped `update(...)` or `delete()` — always include a `where` clause.
- Do not reach for `knexQuery()` for reads when Lucid exposes the operation — drop to Knex only for genuinely missing methods.
- Do not acquire row locks outside a transaction — wrap in `db.transaction(async (trx) => ...)` and build off `trx`.
- Do not call `.pojo()` when hooks are load-bearing for correctness — keep models hydrated.
- Do not call `.sideload(...)` when only one transformer consumes the context — dependency-inject the value instead.
- Do not call `.limit(n)` inside a relationship preload when the intent is "n per parent" — `groupLimit(n).groupOrderBy(col, dir)`.

## Invalid Patterns

- Do not concatenate user input into a raw SQL string — always pass bindings.
- Do not expect `.returning(...)` to work on MySQL — it silently ignores; the query resolves to the affected-rows count.
- Do not chain additional builder methods after `.knexQuery()` — the returned object is a Knex query, not a Lucid builder.
- Do not issue row locks through `db.from(...)` outside a transaction — `trx.from(...)` inside `db.transaction(...)`.
- Do not call `update`, `delete`, `increment`, or `decrement` on a read-mode query client — throws.
- Do not expect hooks to fire on `.pojo()` queries — hooks require model instances.
- Do not reuse a query builder instance across parallel call sites that refine it — `.clone()` to branch.

## Recipes

### Row locks inside a transaction

```ts
import db from '@adonisjs/lucid/services/db'

await db.transaction(async (trx) => {
  const job = await trx
    .from('jobs')
    .where('status', 'pending')
    .orderBy('created_at', 'asc')
    .forUpdate()
    .skipLocked()
    .first()

  if (!job) {
    return
  }

  await trx.from('jobs').where('id', job.id).update({ status: 'processing' })
})
```

### Filter on JSON columns

PostgreSQL and MySQL only; SQLite falls back to textual emulation suitable for simple comparisons.

```ts
const darkModeUsers = await db
  .from('users')
  .whereJsonPath('preferences', '$.theme', 'dark')

const premiumUsers = await db
  .from('users')
  .whereJsonSuperset('flags', { premium: true })

const minimalFlags = await db
  .from('users')
  .whereJsonSubset('flags', { premium: true, beta: true, internal: false })
```

### Upsert with `onConflict().merge()`

Conflict target: column, column array, or no argument (matches any unique constraint).

```ts
// Update every column from the insert payload on conflict
await db
  .table('users')
  .insert({ email: 'virk@adonisjs.com', name: 'Harminder' })
  .onConflict('email')
  .merge()

// Update only a subset of columns on conflict
await db
  .table('users')
  .insert({ email: 'virk@adonisjs.com', name: 'Harminder', last_seen_at: new Date() })
  .onConflict('email')
  .merge(['last_seen_at'])

// Set explicit values on conflict with a db.raw expression
await db
  .table('users')
  .insert({ email: 'virk@adonisjs.com', login_count: 1 })
  .onConflict('email')
  .merge({ login_count: db.raw('users.login_count + 1') })

// Silently skip conflicting rows
await db
  .table('users')
  .insert({ email: 'virk@adonisjs.com' })
  .onConflict('email')
  .ignore()
```

### Clone a base query for result variants

Without `.clone()`, follow-up modifiers mutate the shared builder.

```ts
const baseQuery = db.from('posts').where('is_published', true)

const recent = await baseQuery.clone().orderBy('created_at', 'desc').limit(10)
const popular = await baseQuery.clone().orderBy('views', 'desc').limit(10)
```

### Return plain objects with `.pojo()`

`afterFind` / `afterFetch` do not fire on `.pojo()` queries — `beforeFind` / `beforeFetch` still fire (they operate on the builder, not the result). If a post-result hook is load-bearing (soft-delete filtering on rows, field decryption), keep models hydrated.

```ts
import Post from '#models/post'

const posts = await Post
  .query()
  .where('is_published', true)
  .orderBy('created_at', 'desc')
  .pojo()
```
