# Vine: record

## Declaration

```ts
vine.record(valueSchema)
```

Validates an object with unknown keys where every value matches `valueSchema`. `valueSchema` can be any Vine type, including a `vine.unionOfTypes([...])`.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- The catalog below is the complete record surface in Vine core. Never invent rule names.
- Use `vine.object({...})` when keys are known at compile time. Use `vine.record(...)` when keys are user-supplied or dynamic.

## Length

- `.minLength(n)` — at least `n` keys.
- `.maxLength(n)` — at most `n` keys.
- `.fixedLength(n)` — exactly `n` keys.

## Custom key validation

- `.validateKeys((keys, field) => void)` — callback receives the array of keys and the [field context](https://vinejs.dev/docs/field_context). Call `field.report(message, errorCode, field)` to mark a key invalid.
