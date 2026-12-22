# Vine: accepted

## Declaration

```ts
vine.accepted()
```

For HTML checkbox semantics. Field must be present with one of `"on" | "1" | "yes" | "true"`. Normalizes to `true` on success.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- `vine.accepted()` has no chainable rules beyond modifiers. The type is the validation. Use `.optional()` only if the form may legitimately omit the checkbox; without `.optional()`, an unchecked checkbox (sent as nothing) is a validation error — which is usually the intent for terms-of-service style fields.
