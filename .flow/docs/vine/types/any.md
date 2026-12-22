# Vine: any

## Declaration

```ts
vine.any()
```

Disables type-checking for the field. The value passes through unchanged. Use only when no narrower type fits.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- `vine.any()` has no chainable rules. There is nothing to validate beyond presence (which `.optional()` controls). If you find yourself wanting rules here, you picked the wrong type — switch to `vine.string()` / `vine.number()` / etc.
