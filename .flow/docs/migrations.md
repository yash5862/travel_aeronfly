# Migrations

## Contents

Read when creating or changing database schema with Lucid migrations.

- Scaffolding and naming migrations
- Creating, altering, renaming, and dropping tables
- Defining constraints and foreign keys
- Backfilling data safely during schema changes
- Running, rolling back, and inspecting migrations
- Generating or dumping schema artifacts

## Recommended Defaults

- Scaffold migrations via `node ace make:migration <name> --create=<table>` or `--alter=<table>`. Files land in `database/migrations/` with timestamp prefixes.
- Generate a model alongside its first migration via `node ace make:model <Name> --migration`.
- Each migration extends `BaseSchema` from `@adonisjs/lucid/schema`. Implement `async up()` / `async down()`. Set `protected tableName = '...'`.
- Use `static disableTransactions = true` only when a specific statement cannot run inside a transaction (e.g., PostgreSQL `CREATE INDEX CONCURRENTLY`).
- Use `this.schema.createTable(name, cb)` / `alterTable(name, cb)` / `dropTable(name)` for DDL.
- Use `createTableIfNotExists` / `dropTableIfExists` when the migration must be resilient to partial prior state.
- `await this.schema.renameTable(from, to)` returns `Promise<void>` and cannot be chained.
- Guard schema changes that may run with diverging history via `await this.schema.hasTable(...)` and `await this.schema.hasColumn(...)`.
- Use the schema builder over raw SQL when the builder expresses the operation. `this.schema.raw(sql)` accepts only a SQL string (no bindings).
- Use `this.raw(sql, bindings)` from `BaseSchema` for parameterized SQL, then pass the result into a builder method (e.g., `defaultTo`).
- Use `this.defer(callback)` for data operations (backfills, transforms, cross-table copies). Schema operations and `defer` callbacks run in registration order — DDL → backfill → tighten constraint. Deferred callbacks are skipped in `--dry-run`.
- Split a large data backfill into its own migration file, separate from destructive DDL.
- Use two explicit `timestamp('created_at')` and `timestamp('updated_at')` calls. The `timestamps(true, true)` shortcut returns `void` and blocks modifier chaining.
- Declare foreign keys explicitly with `onDelete` (and `onUpdate` where it matters): `table.integer('user_id').unsigned().references('users.id').onDelete('CASCADE')`.
- Use column-level shorthand for single-column FKs; use table-level `table.foreign(cols)` for composite or named keys.
- Use column-level modifiers (`.notNullable()`, `.unique()`, `.index()`) for single-column constraints; table-level (`table.primary([...])`, `table.unique([...])`, `table.index([...])`) for composite.
- Toggle nullability via `table.setNullable(column)` / `table.dropNullable(column)`. Use `.alter()` only when restating the full column definition.
- Backfill non-null defaults before tightening to `notNullable()`. Never apply `.notNullable()` to an existing column with `NULL` values without a prior backfill.
- Use `this.now(precision?)` for timestamp defaults. Use `.checkIn([...])` / `.checkBetween(...)` / `.checkLength(...)` / `.checkRegex(...)` for value-set or shape constraints (PG, MySQL 8+, MSSQL, SQLite, Oracle).
- Store enum-shaped columns as `tinyint` paired with an exported `as const` object in `app/values/<name>.ts`. The integer-backed convention is portable across dialects and avoids the operational pain of evolving native database enums.
- Reach for `table.enu(...)` only when the application has an existing dependency on database enums.
- Apply migrations via `node ace migration:run`. The command acquires an advisory lock on PostgreSQL and MySQL. One invocation produces one batch in the `adonis_schema` table.
- Roll back via `node ace migration:rollback`:
  - Default — last batch.
  - `--step=N` — last N files.
  - `--batch=N` — revert to a specific batch (`--batch=0` reverts everything).
- `migration:reset` is shorthand for `migration:rollback --batch=0`.
- `migration:refresh` rolls back then re-runs every migration. `migration:fresh` drops every table and re-runs from scratch (does not call `down`). Pass `--seed` to also run seeders.
- Inspect state via `node ace migration:status`.
- Every lifecycle command accepts:
  - `--dry-run` — prints SQL without executing.
  - `--disable-locks` — skips the advisory lock.
  - `--connection=<name>` — targets a non-default connection.
- `migration:run` and `migration:fresh` also accept `--schema-path=<file>` to bootstrap from a schema dump.
- Use `--dry-run` to review high-risk migrations before any shared environment. Review deferred callbacks separately — they are skipped in dry runs.
- Set `migrations.disableRollbacksInProduction: true` on the connection's migrations config in `config/database.ts`. Write a forward-fix migration in production rather than rolling back.
- Treat `database/schema.ts` as a generated file. Lucid regenerates it after every `migration:run`/`rollback`/`refresh`/`reset`/`fresh`. Run `node ace schema:generate` manually only when the database changed out-of-band.
- Configure schema generation in `config/database.ts` per-connection inside `connections.<name>` under `schemaGeneration` (`enabled`, `outputPath`, `rulesPaths`, `excludeTables`, `schemas`).
- Commit `database/schema.ts` to version control.
- Generate schema dumps via `node ace schema:dump`. Writes `database/schema/<connection>-schema.sql` plus a sidecar `*.meta.json` manifest.
- Dump flags: `--path=<file>` overrides the location; `--connection=<name>` dumps a non-default connection; `--prune` dumps then deletes every migration file from the configured directories.
- Commit dump files alongside migrations. `migration:run` against an empty database loads an existing dump in place of replaying history.
- For multi-connection setups, configure each connection's `migrations.paths: ['./database/<name>/migrations']` and pass `--connection=<name>` to every command. Each connection uses its own `adonis_schema` table.
- Read `bigint` values as JavaScript strings — drivers return them as strings to avoid precision loss. Coerce at the edge.

## Valid Alternatives

- Use `this.schema.table(name, cb)` as an alias for `alterTable`.
- Use `datetime` and `bigint` as aliases for `dateTime` and `bigInteger`.
- Use either column-level FK form: shorthand `references('users.id')` or long form `references('id').inTable('users')`.
- Use `createTableIfNotExists` / `dropTableIfExists` when the migration must be resilient to partial prior state.
- Use `schema:dump --prune` on established projects when replaying old migrations has become CI or local-setup friction.
- Use `this.schema.raw(sql)` when the builder cannot express the DDL (vendor extensions, custom triggers, `CREATE EXTENSION`).
- Use `timestamp(col, { useTz: true })` when timezone-aware columns are required (PostgreSQL `timestamptz`, MSSQL `DATETIME2`).
- Use `table.enu(...)` when the application has an existing dependency on database enums.

## Avoid By Default

- Do not use `table.timestamps(true, true)` — two explicit `timestamp('created_at')` / `timestamp('updated_at')` calls.
- Do not run queries directly inside `up`/`down` (e.g., `await this.db.from(...)`) — `this.defer(cb)`.
- Do not disable transactions per-migration — leave transactions on unless a statement requires `static disableTransactions = true`.
- Do not hand-edit `database/schema.ts` — schema rules in `config/database.ts` or model-level overrides.
- Do not pass `--no-schema-generate` — only when the schema file is intentionally hand-maintained.
- Do not run `migration:rollback` in production — write a forward-fix migration.
- Do not edit a migration file after it has run in any shared environment — add a new migration.
- Do not bundle a large data backfill with destructive DDL in the same migration — split.
- Do not use native database enum columns (`table.enu(...)`) — represent the enum as `tinyint` paired with an exported `as const` object in `app/values/<name>.ts`.

## Invalid Patterns

- Do not pass bindings to `this.schema.raw(sql)` — `this.raw(sql, bindings)` and pass the result into a builder method, or run the query inside `this.defer`.
- Do not chain after `this.schema.renameTable(...)` — returns `Promise<void>`.
- Do not call `.notNullable()` on a column with existing `NULL` values without backfilling first — backfill via `this.defer`, then `setNullable`/`dropNullable` or restate the column.
- Do not treat `bigint` values as JavaScript `number` — drivers return them as strings; coerce at the edge.
- Do not apply schema changes through a different channel (psql, another ORM, GUI) on a Lucid-managed database — write a migration.
- Do not rename or edit the contents of an applied migration file — the filename is the primary key in `adonis_schema`; add a new migration.
- Do not call `migration:run` from inside application request code — Ace command only.

## Recipes

### Scaffold a new-table migration

```sh
node ace make:migration posts --create=posts
```

### Scaffold an alter-table migration

```sh
node ace make:migration add_status_to_posts --alter=posts
```

### Create a table

```ts title="database/migrations/xxxx_create_posts_table.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'posts'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('title').notNullable()
      table.text('body').notNullable()
      table.integer('user_id').unsigned().references('users.id').onDelete('CASCADE')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Add a column to an existing table

```ts title="database/migrations/xxxx_add_status_to_posts.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'posts'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('status').notNullable().defaultTo('draft')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('status')
    })
  }
}
```

### Rename a column safely

Guard with `hasColumn` so the migration is safe on environments where the column was already renamed.

```ts title="database/migrations/xxxx_rename_users_name_to_full_name.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    const hasOldName = await this.schema.hasColumn(this.tableName, 'name')
    if (!hasOldName) {
      return
    }

    this.schema.alterTable(this.tableName, (table) => {
      table.renameColumn('name', 'full_name')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.renameColumn('full_name', 'name')
    })
  }
}
```

### Drop a column safely

```ts title="database/migrations/xxxx_drop_legacy_slug_from_posts.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'posts'

  async up() {
    const hasColumn = await this.schema.hasColumn(this.tableName, 'legacy_slug')
    if (!hasColumn) {
      return
    }

    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('legacy_slug')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('legacy_slug')
    })
  }
}
```

### Add a foreign key with cascade behavior

```ts title="database/migrations/xxxx_add_post_id_to_comments.ts"
this.schema.alterTable('comments', (table) => {
  table
    .integer('post_id')
    .unsigned()
    .references('posts.id')
    .onDelete('CASCADE')
    .onUpdate('CASCADE')
})
```

### Add a composite unique index

```ts title="database/migrations/xxxx_add_unique_membership_index.ts"
this.schema.alterTable('memberships', (table) => {
  table.unique(['tenant_id', 'user_id'], { indexName: 'memberships_tenant_user_unique' })
})
```

### Add a check constraint with allowed values

```ts title="database/migrations/xxxx_add_status_check_to_posts.ts"
this.schema.alterTable('posts', (table) => {
  table.string('status').checkIn(['draft', 'published', 'archived'], 'posts_status_allowed')
})
```

### Store an enum as a `tinyint` column

Back the column with an exported `as const` object in `app/values/<name>.ts`. Migrations stay portable; evolving the enum is a code change, not a schema migration.

```ts title="database/migrations/xxxx_create_posts_table.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'posts'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('title').notNullable()
      table.tinyint('status').notNullable().defaultTo(0)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

```ts title="app/values/post_status.ts"
export const PostStatus = {
  DRAFT: 0,
  PUBLISHED: 1,
  ARCHIVED: 2,
} as const

export type PostStatus = (typeof PostStatus)[keyof typeof PostStatus]
```

### Backfill data during a schema change

Schema operations and `this.defer` callbacks run in registration order. DDL → backfill → tighten constraint is the canonical shape.

```ts title="database/migrations/xxxx_add_display_name_to_users.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.string('display_name').nullable()
    })

    this.defer(async (db) => {
      await db.from('users').update({
        display_name: db.raw("coalesce(full_name, email)"),
      })
    })

    this.schema.alterTable('users', (table) => {
      table.dropNullable('display_name')
    })
  }

  async down() {
    this.schema.alterTable('users', (table) => {
      table.dropColumn('display_name')
    })
  }
}
```

### Split a column into two

For large tables, split DDL and backfill across two migration files so each step deploys independently.

```ts title="database/migrations/xxxx_split_users_name.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.string('first_name').nullable()
      table.string('last_name').nullable()
    })

    this.defer(async (db) => {
      const users = await db.from('users').select('id', 'name')
      for (const user of users) {
        const [first, ...rest] = (user.name ?? '').split(' ')
        await db
          .from('users')
          .where('id', user.id)
          .update({ first_name: first, last_name: rest.join(' ') })
      }
    })

    this.schema.alterTable('users', (table) => {
      table.dropColumn('name')
    })
  }

  async down() {
    this.schema.alterTable('users', (table) => {
      table.string('name')
    })

    this.defer(async (db) => {
      const users = await db.from('users').select('id', 'first_name', 'last_name')
      for (const user of users) {
        await db
          .from('users')
          .where('id', user.id)
          .update({ name: `${user.first_name} ${user.last_name}`.trim() })
      }
    })

    this.schema.alterTable('users', (table) => {
      table.dropColumn('first_name')
      table.dropColumn('last_name')
    })
  }
}
```

### Add a UUID primary key with a database default

On older PostgreSQL versions, add `this.schema.raw('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')` in a separate earlier migration.

```ts title="database/migrations/xxxx_create_sessions_table.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sessions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.integer('user_id').unsigned().references('users.id').onDelete('CASCADE')
      table.timestamp('created_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Write a migration that cannot run in a transaction

```ts title="database/migrations/xxxx_add_posts_title_index.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  static disableTransactions = true

  async up() {
    this.schema.raw('CREATE INDEX CONCURRENTLY posts_title_idx ON posts (title)')
  }

  async down() {
    this.schema.raw('DROP INDEX IF EXISTS posts_title_idx')
  }
}
```

### Roll back

In production, write a forward-fix migration instead.

```sh
# Revert the most recent batch
node ace migration:rollback

# Revert the last file only
node ace migration:rollback --step=1

# Revert everything
node ace migration:rollback --batch=0
```

### Dry-run a migration

Operations registered through `this.defer` are skipped in dry runs.

```sh
node ace migration:run --dry-run
```

### Generate and commit a schema dump

`migration:run` against an empty database loads the dump in place of replaying history, then runs any migrations added after the dump.

```sh
node ace schema:dump
```

Commits two files: `database/schema/<connection>-schema.sql` and `database/schema/<connection>-schema.meta.json`.

### Prune old migrations into a single baseline

Dumps the current schema and deletes every file from the migration directories. Existing databases already have the pruned migrations recorded in `adonis_schema`; fresh databases bootstrap from the dump.

```sh
node ace schema:dump --prune
```

### Run migrations against a non-default connection

```sh
node ace make:migration tenants --connection=tenants_db --create=tenants
node ace migration:run --connection=tenants_db
node ace migration:rollback --connection=tenants_db
node ace migration:status --connection=tenants_db
```
