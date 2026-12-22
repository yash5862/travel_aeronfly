# Vine: array

## Declaration

```ts
vine.array(itemSchema)
```

Validates a JS array where every element matches `itemSchema`. `itemSchema` can be any Vine type (`vine.number()`, `vine.object({...})`, `vine.union([...])`, etc.).

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- The catalog below is the complete array surface in Vine core. Never invent rule names.
- Mutations run before validations. Chain `.compact()` before `.minLength(n)` / `.notEmpty()` so length checks see the cleaned array.

## Length

- `.minLength(n)` — at least `n` items.
- `.maxLength(n)` — at most `n` items.
- `.fixedLength(n)` — exactly `n` items.
- `.notEmpty()` — at least one item (equivalent to `.minLength(1)`).

## Uniqueness

- `.distinct()` — primitive items must be unique. `null` and `undefined` items are skipped.
- `.distinct(propertyName)` — for arrays of objects, items unique on that property. Objects missing the property are skipped.
- `.distinct([propA, propB])` — composite-key uniqueness. Objects missing any key are skipped.

## Mutations

- `.compact()` — drop empty strings, `null`, and `undefined` items. Chain before validations.
