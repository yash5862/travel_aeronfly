# Schema Rules

## Contents

Read when generated schema output needs type or decorator overrides.

- Fixing generated column types
- Applying repo-wide or table-specific type conventions
- Skipping or overriding columns managed outside Lucid
- Customizing primary-key or decorator output
- Understanding rule precedence and regeneration points

## Recommended Defaults

- Schema rules are overrides. Add a rule only when the generator's default emission for the column is wrong or needs narrowing. For unruled columns the generator emits the internal-type default — nullable datetime columns map to `DateTime | null` with `@column.dateTime`, integer columns to `number`, etc. — with nullability inherited from the DB.
- Place schema rules in `database/schema_rules.ts`. Wire `schemaGeneration.rulesPaths` per-connection inside `connections.<name>` in `config/database.ts` (alongside `migrations`). Assert with `satisfies SchemaRules` from `@adonisjs/lucid/types/schema_generator`.
- Top-level keys: `types`, `columns`, `tables`, `primaryKey`. Keep every key present even when empty — diffs stay meaningful as the file grows.
- Internal type targets under `types`: `number`, `bigint`, `decimal`, `boolean`, `string`, `date`, `time`, `DateTime`, `binary`, `json`, `jsonb`, `uuid`, `enum`, `set`, `unknown`.
- Every rule returns `ColumnInfo` `{ tsType, decorators?, imports? }`. `tsType` is the TS type as a string (e.g., `'JSON<any>'`, `` `'admin' | 'user'` ``). Decorator names start with `@column` (`'@column'`, `'@column.date'`, `'@column.dateTime'`).
- Declare every non-built-in type referenced from `tsType` through `imports`. Use `typeImports` for type-only, `namedImports` for runtime values (e.g., `DateTime` from `luxon`).
- Use a function-valued rule `(databaseType) => ColumnInfo` when one internal type needs different handling across concrete database types (e.g., `int8` → `bigint`, smaller integers → `number`).
- Built-in global column defaults inherit unless overridden: `created_at` → `@column.dateTime({ autoCreate: true })`, `updated_at` → `@column.dateTime({ autoCreate: true, autoUpdate: true })`.
- Use a global `types` rule when the refinement applies to every column of an internal type (typed JSON, decimals as `number`).
- Use a global `columns` rule when a named-column convention across tables needs an emission the default can't produce — narrowing a shared `metadata` JSON column to a specific shape, mapping a `currency_code` string to a union, etc.
- Use a table-specific `columns` rule when only one table needs the refinement (narrow `role` to a union).
- Use `tables[name].skipColumns: [...]` for trigger-managed, database-generated, or out-of-band columns. Skipped columns are removed from TS visibility and Lucid change tracking.
- Resolution precedence per column (first match wins): table column → table type → global column → `primaryKey` rule (on detected PK) → global type.
- Generator checks `{dialect}.{columnType}` before the generic mapping (e.g., `mssql.bit` → `boolean`). Use dialect-qualified types only when a rule must match one dialect's interpretation.
- Rules apply at generation time. Run `node ace schema:generate` after editing. Every migration command that regenerates the schema file (`migration:run`, `migration:rollback`, `migration:refresh`, `migration:reset`, `migration:fresh`) also applies the latest rules.
- Use the `primaryKey` rule only when default detection picks the wrong column on a composite key, or when the emitted type must differ. Signature `(tableName, primaryKeys, columns) => { columnName, columnInfo } | undefined`; `undefined` falls back to detection. A column rule for the PK column takes precedence over the `primaryKey` rule.

## Valid Alternatives

- Use a model-level column re-declaration when only one model needs the refinement.
- Define a shared helper type in `types/db.ts` (e.g., `export type JSON<T> = T`) and import it from many rules to reduce duplication.

## Avoid By Default

- Do not add a rule that restates what the generator would emit anyway — rules exist to override, not to mirror.
- Do not repeat the same refinement on every model when the type is uniform across tables — use a global `types` or `columns` rule.
- Do not reach for the `primaryKey` rule on ordinary tables — Lucid's detection handles every common case; use it only on composite keys or non-default emission.
- Do not use `skipColumns` for columns the application still reads — skipping removes them from TypeScript visibility and from Lucid's change tracking.

## Invalid Patterns

- Do not hand-edit `database/schema.ts` — every regeneration overwrites the file.
- Do not omit `imports` for a `tsType` that depends on a non-built-in type — the generated file fails to compile.
- Do not expect rules to apply at runtime — rules apply at generation time; re-run `schema:generate` (or a migration command) after editing.
- Do not include `| null` in `tsType`. The generator appends `| null` for nullable columns from the migration. Adding it manually emits `T | null | null`.

## Recipes

### Scaffold `database/schema_rules.ts`

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  types: {},
  columns: {},
  tables: {},
} satisfies SchemaRules
```

```ts title="config/database.ts"
import { defineConfig } from '@adonisjs/lucid'

export default defineConfig({
  connection: 'sqlite',
  connections: {
    sqlite: {
      client: 'better-sqlite3',
      connection: { filename: 'tmp/db.sqlite3' },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      schemaGeneration: {
        enabled: true,
        outputPath: 'database/schema.ts',
        rulesPaths: ['./database/schema_rules.ts'],
      },
    },
  },
})
```

### Add a repo-wide typed JSON rule

Models can narrow further through a model-level override.

```ts title="types/db.ts"
export type JSON<T> = T
```

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  types: {
    json: {
      tsType: 'JSON<any>',
      decorators: [{ name: '@column' }],
      imports: [{ source: '#types/db', typeImports: ['JSON'] }],
    },
    jsonb: {
      tsType: 'JSON<any>',
      decorators: [{ name: '@column' }],
      imports: [{ source: '#types/db', typeImports: ['JSON'] }],
    },
  },
} satisfies SchemaRules
```

### Refine an enum column to a union on one table

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    users: {
      columns: {
        role: {
          tsType: `'admin' | 'moderator' | 'user'`,
          decorators: [{ name: '@column' }],
        },
      },
    },
  },
} satisfies SchemaRules
```

### Skip a generated / trigger-managed column

Skipped columns are removed from the generated class. Raw SQL still reaches them; TS does not.

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    posts: {
      skipColumns: ['search_tsv', 'ltree_path'],
    },
  },
} satisfies SchemaRules
```

### Apply a table-specific `types` rule

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  types: {
    json: {
      tsType: 'JSON<any>',
      decorators: [{ name: '@column' }],
      imports: [{ source: '#types/db', typeImports: ['JSON'] }],
    },
  },
  tables: {
    audit_events: {
      types: {
        json: {
          tsType: 'Record<string, unknown>',
          decorators: [{ name: '@column' }],
        },
      },
    },
  },
} satisfies SchemaRules
```

### Branch on the concrete database type

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  types: {
    bigint: (databaseType) => ({
      tsType: databaseType === 'int8' ? 'bigint' : 'number',
      decorators: [{ name: '@column' }],
    }),
  },
} satisfies SchemaRules
```

### Custom primary key emission for one table

```ts title="database/schema_rules.ts"
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    oauth_states: {
      primaryKey: (_tableName, primaryKeys, columns) => {
        const columnName = primaryKeys[0]
        if (!columnName || !columns[columnName]) {
          return undefined
        }

        return {
          columnName,
          columnInfo: {
            tsType: 'string',
            decorators: [{ name: '@column', args: { isPrimary: true } }],
          },
        }
      },
    },
  },
} satisfies SchemaRules
```
