# Vine: literal

## Declaration

```ts
vine.literal(expectedValue)
```

Ensures the field equals exactly `expectedValue`. Coercions applied before comparison:

- Expected is `boolean` — `true | 1 | "1" | "true" | "on"` → `true`; `false | 0 | "0" | "false"` → `false`.
- Expected is `number` — string representation is converted to a number.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- `vine.literal()` has no chainable rules. The expected value is the validation. Primary use is as a discriminant inside `vine.union` / `vine.group` (e.g., `type: vine.literal('email')`).
