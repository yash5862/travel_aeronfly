# Vine: number

## Declaration

```ts
vine.number()
vine.number({ strict: true })
```

Accepts numbers or the string representation of a number (converted via `Number()`). Fails on `Number.POSITIVE_INFINITY` / `Number.NEGATIVE_INFINITY`. Pass `{ strict: true }` to disallow string representations — value must already be a JS number.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- The catalog below is the complete number surface available in this app. No rule outside it exists. Never invent rule names.

## Range

- `.min(n)` — value ≥ `n`.
- `.max(n)` — value ≤ `n`.
- `.range([min, max])` — value within `[min, max]` inclusive.

## Sign

- `.positive()` — value > 0 (zero fails).
- `.negative()` — value < 0 (zero fails).
- `.nonNegative()` — value ≥ 0.
- `.nonPositive()` — value ≤ 0.

## Precision

- `.decimal(n)` — exactly `n` decimal places.
- `.decimal([min, max])` — decimal places within range.
- `.withoutDecimals()` — integer only.

## Restriction list

- `.in(values)` — value must be in the array.

## Database

- `.unique(options | callback)` — value must NOT exist in a database table.
  - Options: `{ table, column?, connection?, caseInsensitive?, filter? }`. Always pass `column` when the field name differs from the column name. `filter: (db, value, field) => void` appends WHERE clauses (use for excluding the current row on update with `field.meta`).
  - Callback: `(db, value, field) => Promise<boolean>` returning `true` when the value is unique. Use when the options form is not enough (joins, soft-delete filtering).
- `.exists(options | callback)` — value MUST exist in a database table. Same options object as `.unique`. Callback returns `true` when the value exists.

Override default messages via the rule keys `database.unique` and `database.exists` in the messages provider.
