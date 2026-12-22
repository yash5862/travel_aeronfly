# Vine: enum

## Declaration

```ts
vine.enum(['admin', 'moderator', 'user'])
vine.enum(Roles)                              // TypeScript enum
vine.enum((field) => computeOptions(field))   // deferred
```

Value must be one of the listed options. Return type narrows to the union of the option values — prefer over `vine.string().in([...])` when the set is known at compile time.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- `vine.enum()` has no chainable rules. The option list is the validation. Use deferred callback form when options depend on sibling field values (`field.parent.<other>`).
- Inside a deferred callback, return the array with `as const` so the union type narrows correctly.
