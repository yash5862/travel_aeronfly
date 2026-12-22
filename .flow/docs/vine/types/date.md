# Vine: date

## Declaration

```ts
vine.date()
vine.date({ formats: ['YYYY/DD/MM', 'x'] })
vine.date({ formats: ['iso8601'] })
```

Validates a string formatted as a date or datetime. Returns a JS `Date`. Default accepted formats: `YYYY-MM-DD` and `YYYY-MM-DD HH:mm:ss`. Pass `formats` (Day.js tokens, or the special `'iso8601'`) to override.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- The catalog below is the complete date surface in Vine core. Never invent rule names.
- For dynamic / computed expected values, pass a callback form so the value is recomputed on each validation (prevents stale capture under precompiled schemas).
- Comparison `compare` unit defaults to `day` (compares year+month+day). Override per rule when finer granularity is needed.

## Comparison against a fixed value

- `.equals(value, options?)` — date equals `value`.
- `.after(value, options?)` — date strictly after.
- `.afterOrEqual(value, options?)` — date after or equal.
- `.before(value, options?)` — date strictly before.
- `.beforeOrEqual(value, options?)` — date before or equal.

Options: `{ compare?: 'day' | 'minute' | 'hour' | 'month' | 'year' | 'second', format?: string }`. Callback form `(field) => value` for dynamic values.

## Comparison against another field

- `.sameAs(otherField)` — equals another field's value.
- `.notSameAs(otherField)` — differs from another field's value.
- `.afterField(otherField, options?)` — strictly after another field's value.
- `.afterOrSameAs(otherField, options?)` — after or equal another field's value.
- `.beforeField(otherField, options?)` — strictly before another field's value.
- `.beforeOrSameAs(otherField, options?)` — before or equal another field's value.

Options: `{ compare?, format? }` same as fixed-value rules.

## Day-of-week

- `.weekend()` — date is Saturday or Sunday.
- `.weekday()` — date is Monday through Friday.

## Global transform

Convert all `vine.date()` outputs to a different type (e.g., Luxon `DateTime`) once at app bootstrap:

```ts
import { DateTime } from 'luxon'
import { VineDate } from '@vinejs/vine'

declare module '@vinejs/vine/types' {
  interface VineGlobalTransforms {
    date: DateTime
  }
}

VineDate.transform((value) => DateTime.fromJSDate(value))
```

After this, every `vine.date()` field yields `DateTime` instances with type narrowing intact.
