# Vine: object

## Declaration

```ts
vine.object({
  username: vine.string(),
  password: vine.string(),
})
```

Validates an object literal with the declared properties. Unknown properties in the input are dropped from the output by default.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.
- `.allowUnknownProperties()` — copy unknown input properties into the output via `deepClone`. Applies to the current object level; chain on a nested `vine.object({...})` to allow unknown keys there too.

## Rule discipline

- The shape (declared properties) IS the validation. There are no per-rule chains like `vine.string()` has.
- Use **groups** (`vine.group(...)` + `.merge(...)`) to express conditional property sets that depend on sibling values — produces discriminated-union types.
- Use **property spread** (`...other.getProperties()`) to compose schemas without losing type safety.

## Composition

- `.merge(group)` — merges a `vine.group([...])` into the object. Each `.merge()` call intersects with the existing shape.
- `...schema.getProperties()` — spreads cloned properties from another object schema into this one.

## Conditional shape (groups)

`vine.group([...])` accepts an array of conditions. The first matching condition's schema is merged into the parent object.

- `vine.group.if((data, field) => boolean, { ...schema })` — use the schema when the predicate returns true.
- `vine.group.else({ ...schema })` — fallback schema when no `if` matches. Must be last.
- `.otherwise((_, field) => field.report(message, code, field))` — chained on the group; reports a custom error when no `if` matches and no `.else()` is present.
