# Vine: string

## Declaration

```ts
vine.string()
```

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

Empty strings are allowed unless the `convertEmptyStringsToNull` config converts them.

## Rule discipline

- The catalog below is the complete string surface available in this app. No rule outside it exists. If a rule you want is not listed, register a custom rule via the Vine extension API — never invent rule names.
- Chain mutations before validations that depend on the mutated value. `vine.string().trim().email()` — not the reverse.

## Length

- `.minLength(n)` — at least `n` characters.
- `.maxLength(n)` — at most `n` characters.
- `.fixedLength(n)` — exactly `n` characters.

## Format and identifier

- `.email(options?)` — valid email per `validator.js` `isEmail`. Options pass through.
- `.url(options?)` — valid URL per `validator.js` `isURL`. Options pass through.
- `.activeUrl()` — URL has valid `A` / `AAAA` DNS records via `dns.promises.resolve`.
- `.regex(pattern)` — value matches the supplied `RegExp`. Pass a `RegExp` literal or `new RegExp('...')`.
- `.alpha({ allowSpaces?, allowUnderscores?, allowDashes? })` — letters only, with optional spaces / underscores / dashes.
- `.alphaNumeric({ allowSpaces?, allowUnderscores?, allowDashes? })` — letters and digits, with optional spaces / underscores / dashes.
- `.ascii()` — ASCII only.
- `.ipAddress({ version?: 4 | 6 })` — valid IPv4 or IPv6 (both by default).
- `.uuid({ version?: number[] })` — valid UUID. Optional version restriction (1–8).
- `.ulid()` — valid ULID per canonical spec.
- `.jwt()` — valid JWT format.
- `.hexCode()` — valid hex color code.
- `.iban()` — valid IBAN.
- `.coordinates()` — latitude and longitude string.
- `.creditCard({ provider?: ('amex'|'dinersclub'|'discover'|'jcb'|'mastercard'|'unionpay'|'visa')[] } | (field) => options)` — valid credit card; optionally restrict providers.
- `.mobile(options? | (field) => options)` — valid mobile per `validator.js` `isMobilePhone`. Callback form for runtime options.
- `.passport({ countryCode: string[] } | (field) => options)` — valid passport for given country codes.
- `.postalCode({ countryCode: string[] }? | (field) => options)` — valid postal code; optional country restriction.

## Composition

- `.startsWith(substring)` — value starts with `substring`.
- `.endsWith(substring)` — value ends with `substring`.

## Comparison

- `.sameAs(otherField)` — equals the value of `otherField` in the parent object.
- `.notSameAs(otherField)` — differs from `otherField`'s value.
- `.confirmed({ as?: string })` — sibling field must match. Default sibling name is `<field>_confirmation`; override with `as`.

## Restriction lists

- `.in(values | (field) => values)` — value must be in the list. Callback runs per validation.
- `.notIn(values | (field) => values)` — value must NOT be in the list. Callback runs per validation.

Prefer `vine.enum([...])` over `.in([...])` for a closed set known at compile time — better type inference downstream. See `<harness>/vine/types/enum.md`.

## Database

- `.unique(options | callback)` — value must NOT exist in a database table.
  - Options: `{ table, column?, connection?, caseInsensitive?, filter? }`. Always pass `column` when the field name differs from the column name. `filter: (db, value, field) => void` appends WHERE clauses (use for excluding the current row on update with `field.meta`).
  - Callback: `(db, value, field) => Promise<boolean>` returning `true` when the value is unique. Use when the options form is not enough (joins, soft-delete filtering).
- `.exists(options | callback)` — value MUST exist in a database table. Same options object as `.unique`. Callback returns `true` when the value exists.

Override default messages via the rule keys `database.unique` and `database.exists` in the messages provider.

## Mutations

Mutations normalize the input. They never reject. Chain them before any validation that depends on the mutated value.

- `.trim()` — strip surrounding whitespace.
- `.normalizeEmail(options?)` — per `validator.js` `normalizeEmail`.
- `.normalizeUrl(options?)` — per the `normalize-url` package.
- `.escape()` — escape HTML entities.
- `.toLowerCase()` — lowercase the value.
- `.toUpperCase()` — uppercase the value.
- `.toCamelCase()` — camel-case the value.
