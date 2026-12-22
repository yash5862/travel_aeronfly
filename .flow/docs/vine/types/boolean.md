# Vine: boolean

## Declaration

```ts
vine.boolean()
vine.boolean({ strict: true })
```

Accepts `true | false | 1 | 0 | "1" | "0" | "true" | "false" | "on"` and coerces to a boolean. Pass `{ strict: true }` to disallow string/number representations — value must already be a JS boolean.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- `vine.boolean()` has no chainable rules beyond the constructor options and modifiers. The type itself is the validation.
