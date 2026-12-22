# Validation

## Contents

Read when creating, editing, or wiring a validator.

- Scaffolding and organizing validator files
- Choosing field shapes and required or nullable behavior
- Reusing or composing validator pieces
- Validating files, foreign keys, and conditional inputs
- Wiring validation into requests and error handling
- Configuring messages, transforms, and custom rules

## Type docs are mandatory reading

- **Whenever a field of a Vine type you have not yet read this session enters your validator design, read that type's doc per the routing table below — before writing any rule on that field.** Skipping is not optional.
- Read each type doc once per session. Once its content is in your context, do not re-read it.
- Never synthesize, alias, or guess rule names from training data. If a rule is not in the catalog, register a custom rule via the Vine extension API.

Routing table — every Vine type maps to exactly one type doc:

| Vine type                                                        | Read in full                          |
| ---------------------------------------------------------------- | ------------------------------------- |
| `vine.string()`                                                  | `<harness>/vine/types/string.md`      |
| `vine.number()`                                                  | `<harness>/vine/types/number.md`      |
| `vine.boolean()`                                                 | `<harness>/vine/types/boolean.md`     |
| `vine.date()`                                                    | `<harness>/vine/types/date.md`        |
| `vine.enum(...)`                                                 | `<harness>/vine/types/enum.md`        |
| `vine.literal(...)`                                              | `<harness>/vine/types/literal.md`     |
| `vine.array(...)`                                                | `<harness>/vine/types/array.md`       |
| `vine.object({...})`                                             | `<harness>/vine/types/object.md`      |
| `vine.record(...)`                                               | `<harness>/vine/types/record.md`      |
| `vine.tuple([...])`                                              | `<harness>/vine/types/tuple.md`       |
| `vine.union(...)` / `vine.unionOfTypes(...)` / `vine.group(...)` | `<harness>/vine/types/union.md`       |
| `vine.accepted()`                                                | `<harness>/vine/types/accepted.md`    |
| `vine.file(...)`                                                 | `<harness>/vine/types/file.md`        |
| `vine.any()`                                                     | `<harness>/vine/types/any.md`         |

## Recommended Defaults

- Scaffold validators via `node ace make:validator <resource>` (singular).
- Place validator files under `app/validators/` named after the resource in singular form. Group action-specific validators for the same resource in one file.
- Pre-compile with `vine.create({...})`. Use `vine.create(vine.object({...}))` only when the top-level schema is built separately.
- Export one named validator per use case (`createUserValidator`, `updateUserValidator`, `signupValidator`).
- Duplicate field rules by default. VineJS chains are cheap; readability beats reuse.
- Reach for `.partial(...)`, `.pick(...)`, `.omit(...)`, `.getProperties()` only at 5+ identical fields with no rule variance across siblings.
- Field-factory helpers (`const password = () => vine.string().minLength(8)...`) only across 3+ different resources where no validator owns the rule. Never for siblings of the same resource.
- Import VineJS as `import vine from '@vinejs/vine'`.
- Fields are required by default. Use `.optional()` to allow `undefined`/`null` and drop the field when `undefined`. Use `.nullable()` to require the field but allow `null` (preserved). Use `.nullable().optional()` for both.
- Apply `request.validateUsing(<validator>)` in controllers. Body fields at top level. User-supplied headers under `headers` key in a nested `vine.object(...)`. Other nested keys for query string or merged data.
- Route params are not validated through the validator — read via `params` on `HttpContext`, constrain shape via route matchers.
- Cookies are not validated through the validator — read via `request.encryptedCookie(...)` / `request.cookie(...)` / `request.plainCookie(...)`.
- Let `request.validateUsing(...)` throw — the global handler converts via content negotiation:
  - API: 422 with `{ errors: [{ field, rule, message }] }`.
  - Inertia: redirect back; errors via Inertia shared state.
  - Hypermedia: redirect back; errors flashed to the session.
- Use `<compiledValidator>.validate(data, options?)` directly when validating outside an HTTP request (jobs, commands, services). The caller handles failures.
- Use `vine.file(...)` for multipart file validation. Validated files come back as typed `MultipartFile` instances.
- Use `vine.group(...)` or `vine.union(...)` when conditional branches change the output shape (discriminated unions). Use `vine.unionOfTypes(...)` when union members are distinct types and need no custom predicates. Reach for `.requiredWhen(...)` only when the object shape stays the same and one field's required-ness depends on another.
- Whitelist fixed-set fields with `vine.enum(...)` or `vine.literal(...)` (status, role, kind, category) rather than open-ended strings.
- Decide nullability explicitly per field. Do not leave the choice implicit.
- Use `vine.accepted()` for "must accept terms" checkbox-style inputs.
- Ship VineJS default messages. Configure custom messages only when the user explicitly asks for specific copy.
- Configure messages globally via `vine.messagesProvider = new SimpleMessagesProvider({...})` in `start/validator.ts`. Use `{{ field }}` placeholder; field-specific keys (`username.required`) override global keys (`required`).
- When `@adonisjs/i18n` is installed, define per-locale messages in `resources/lang/<locale>/validator.json` under `shared.messages` and `shared.fields`.
- Apply a global `VineDate.transform(...)` in `start/validator.ts` when validated `date` outputs should be a uniform type app-wide (e.g., Luxon `DateTime`). Augment `VineGlobalTransforms` so types reflect the chosen output.
- Use `vine.withMetaData<T>()` plus `vine.createRule(...)` for custom rules that depend on runtime context.
- Use `.clone()` when reusing a schema as a base — schema APIs mutate the underlying instance.
- Keep global VineJS configuration in `start/validator.ts`. Keep ordinary validation rules in validator files under `app/validators/`.
- On failure `request.validateUsing(...)` throws `ValidationError`. `error.messages` carries `{ field, message, rule, index?, meta? }`.

## Valid Alternatives

- Use `vine.validate({ schema, data })` for one-off validation.
- Use `vine.create(vine.object({...}))` when the top-level schema is built separately.
- Use `.requiredWhen(...)` when the object shape stays the same and only required-ness toggles at runtime.
- Use `.clone()` when reusing a schema as a base.
- Use `.pick(...)`, `.omit(...)`, `.getProperties()` for schema composition when 5+ fields are identical across sibling validators and no rule varies.
- Use per-field `.transform(...)` on supported scalar types when a global transform is not desired.

## Avoid By Default

- Do not factor field rules into top-level consts (`const nameField = vine.string()...`) because two validators share a chain — duplicate the chain in each validator.
- Do not use factory helpers for fields shared between sibling validators of the same resource — duplicate the rule chain.
- Do not derive `update<Resource>Validator` from `create<Resource>Validator` via `.partial(...).omit(...)` — write each independently.
- Do not validate typed data through `vine.string().regex(...)` — pick the typed primitive (`vine.date()`, `vine.number()`, `vine.boolean()`, `vine.enum(...)`, `vine.literal(...)`).
- Do not reach for `.requiredWhen(...)` when the real shape is a discriminated union — `vine.union(...)` / `vine.group(...)`.
- Do not repeat per-field date transforms across many validators when the whole app wants the same output type — global `VineDate.transform(...)`.
- Do not put request-specific validation rules in controller bodies — keep them in validator files.
- Do not name validator files after the controller or page flow — resource-named files in singular form.
- Do not write one generic create validator when the app has multiple creation flows that may diverge — separate action-specific validators.
- Do not propose error message overrides unprompted. A brief listing user-facing copy is not an automatic trigger — confirm with the user first.
- Do not write per-validator custom messages when global messages cover the case — `vine.messagesProvider` once in `start/validator.ts`.
- Do not validate route params through the validator — `params` on `HttpContext` + route matchers.
- Do not validate cookies through the validator — request cookie helpers.

## Invalid Patterns

- Do not assume `.transform(...)` is available on `array`, `object`, `record`, or `tuple` — it is not.
- Do not assume optional fields stay present in output when the value is `undefined` — `.optional()` removes them from output.
- Do not use `request.all()` as a substitute for validator wiring — `request.validateUsing(<validator>)`.
- Do not put ordinary request-validator rules into `start/validator.ts` — that file is reserved for global transforms, custom rules, and the messages provider.
- Do not wrap `request.validateUsing(...)` in `try`/`catch` to localize failures the global exception layer already handles.

## Recipes

### Create a reusable validator

```ts title="app/validators/user.ts"
import vine from '@vinejs/vine'

export const createUserValidator = vine.create({
  username: vine.string().minLength(3).maxLength(32),
  email: vine.string().email(),
  password: vine.string().minLength(8).maxLength(32).confirmed(),
})
```

### Group resource validators in one singular file

```ts title="app/validators/user.ts"
import vine from '@vinejs/vine'

export const signupValidator = vine.create({
  email: vine.string().email(),
  password: vine.string().minLength(8),
})

export const updateUserValidator = vine.create({
  fullName: vine.string().nullable().optional(),
})
```

### Use action-specific validator names for divergent resource flows

```ts title="app/validators/user.ts"
import vine from '@vinejs/vine'

export const signupValidator = vine.create({
  email: vine.string().email(),
  password: vine.string().minLength(8),
})

export const createUserValidator = vine.create({
  email: vine.string().email(),
  role: vine.enum(['admin', 'member']),
})
```

### Compose sibling validators of one resource

Only when 5+ fields are identical across siblings and no rule varies. Otherwise duplicate.

```ts title="app/validators/user.ts"
import vine from '@vinejs/vine'

export const createUserValidator = vine.create({
  username: vine.string(),
  email: vine.string().email(),
  password: vine.string(),
})

export const updateUserValidator = vine.create(
  createUserValidator.schema.partial(['username', 'email']).omit(['password'])
)
```

### Factor a shared field rule when no validator owns it

Only when 3+ validators across different resources need the same field shape and no validator owns the rule.

```ts title="app/validators/auth.ts"
import vine from '@vinejs/vine'

const password = () => vine.string().minLength(8).maxLength(32)

export const signupValidator = vine.create({
  email: vine.string().email(),
  password: password().confirmed({ as: 'passwordConfirmation' }),
})

export const passwordResetValidator = vine.create({
  token: vine.string(),
  password: password().confirmed({ as: 'passwordConfirmation' }),
})

export const changePasswordValidator = vine.create({
  currentPassword: vine.string(),
  password: password().confirmed({ as: 'passwordConfirmation' }),
})
```

### Allow `null` but keep the field in output

```ts
export const profileValidator = vine.create({
  country: vine.string().nullable(),
})
```

### Allow omission or `null`

```ts
export const profileValidator = vine.create({
  country: vine.string().nullable().optional(),
})
```

### Conditional required field

Use when the object shape stays the same and only one field becomes required.

```ts
export const athleteValidator = vine.create({
  discipline: vine.enum(['volleyball', 'handball']),
  volleyballLevel: vine
    .enum(['senior', 'u21', 'u19', 'u17'])
    .optional()
    .requiredWhen('discipline', '=', 'volleyball'),
})
```

### Conditional union with better type safety

Prefer this over many optional fields when the shape is really a discriminated union.

```ts
import vine from '@vinejs/vine'

const fiscalHost = vine.group([
  vine.group.if((data) => data.type === 'stripe', {
    type: vine.literal('stripe'),
    account_id: vine.string(),
  }),
  vine.group.if((data) => data.type === 'paypal', {
    type: vine.literal('paypal'),
    email: vine.string().email(),
  }),
  vine.group.if((data) => data.type === 'open_collective', {
    type: vine.literal('open_collective'),
    project_url: vine.string().url(),
  }),
])

export const fiscalHostValidator = vine.create(
  vine.object({
    type: vine.enum(['stripe', 'paypal', 'open_collective']),
  }).merge(fiscalHost)
)
```

### Top-level union of distinct types

```ts
export const validator = vine.create({
  health_check: vine.unionOfTypes([
    vine.boolean(),
    vine.string().url(),
  ]),
})
```

### Array of objects with uniqueness

```ts
export const usersValidator = vine.create({
  users: vine
    .array(
      vine.object({
        email: vine.string().email(),
        company_id: vine.number(),
      })
    )
    .distinct(['email', 'company_id']),
})
```

### Validate an uploaded file

```ts title="app/validators/profile.ts"
export const updateAvatarValidator = vine.create({
  avatar: vine.file({
    size: '2mb',
    extnames: ['jpg', 'jpeg', 'png'],
  }),
})
```

### Uniqueness check against a database table

```ts title="app/validators/user.ts"
export const signupValidator = vine.create({
  email: vine.string().email().unique({ table: 'users', column: 'email' }),
})
```

### Uniqueness on update — exclude the current row via metadata

```ts title="app/validators/user.ts"
export const updateUserValidator = vine
  .withMetaData<{ userId: number }>()
  .create({
    email: vine.string().email().unique({
      table: 'users',
      column: 'email',
      filter: (db, _value, field) => {
        db.whereNot('id', field.meta.userId)
      },
    }),
  })
```

```ts title="app/controllers/users_controller.ts"
const payload = await updateUserValidator.validate(request.all(), {
  meta: { userId: user.id },
})
```

### Uniqueness with a callback (model / soft-delete aware)

```ts title="app/validators/user.ts"
import User from '#models/user'

export const signupValidator = vine.create({
  email: vine.string().email().unique(async (_db, value) => {
    const existing = await User.query().where('email', value).whereNull('deleted_at').first()
    return existing === null
  }),
})
```

### Existence check (FK lookup)

```ts title="app/validators/subscription.ts"
export const subscribeValidator = vine.create({
  plan: vine.string().exists({ table: 'plans', column: 'slug' }),
})
```

### Validate query strings and headers in one validator

```ts title="app/validators/user.ts"
import vine from '@vinejs/vine'

export const listUsersValidator = vine.create({
  filters: vine.object({
    page: vine.number().optional(),
    limit: vine.number().optional(),
  }),
  headers: vine.object({
    'x-api-key': vine.string(),
  }),
})
```

```ts title="app/controllers/users_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { listUsersValidator } from '#validators/user'

export default class UsersController {
  async index({ request }: HttpContext) {
    const payload = await request.validateUsing(listUsersValidator)
    // payload.filters.page, payload.headers['x-api-key']
  }
}
```

### Configure global validation messages

`{{ field }}` is replaced with the field name. Field-specific keys override global keys.

```ts title="start/validator.ts"
import vine, { SimpleMessagesProvider } from '@vinejs/vine'

vine.messagesProvider = new SimpleMessagesProvider({
  required: 'The {{ field }} field is required',
  string: 'The value of {{ field }} field must be a string',
  email: 'The value is not a valid email address',
  'username.required': 'Please choose a username for your account',
})
```

### Global date transform

```ts title="start/validator.ts"
import { DateTime } from 'luxon'
import { VineDate } from '@vinejs/vine'

declare module '@vinejs/vine/types' {
  interface VineGlobalTransforms {
    date: DateTime
  }
}

VineDate.transform((value) => DateTime.fromJSDate(value))
```

### Validate data outside HTTP requests

Outside HTTP there is no global handler — the caller handles failures.

```ts title="app/jobs/import_posts_job.ts"
import { createPostValidator } from '#validators/post'

export default class ImportPostsJob {
  async handle(rows: unknown[]) {
    for (const row of rows) {
      try {
        const post = await createPostValidator.validate(row)
        // post is fully typed and trusted
      } catch (error) {
        // log and skip, or collect into a failed-rows report
      }
    }
  }
}
```

### Use metadata when runtime options are required

Pass metadata at the call site: `purchaseValidator.validate(data, { meta: { ccProviders: [...] } })`.

```ts
import vine from '@vinejs/vine'
import type { CreditCardOptions } from '@vinejs/vine/types'

type PurchaseValidatorMetaData = {
  ccProviders: CreditCardOptions['provider']
}

export const purchaseValidator = vine
  .withMetaData<PurchaseValidatorMetaData>()
  .create({
    credit_card: vine.string().creditCard((field) => {
      return {
        provider: field.meta.ccProviders,
      }
    }),
  })
```
