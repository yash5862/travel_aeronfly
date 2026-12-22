# Vine: union

## Declaration

Three union APIs. Pick by shape of the variants.

```ts
// Same-type variants distinguished by data shape:
vine.union([
  vine.union.if(predicate, schema),
  vine.union.else(schema),         // optional fallback
])

// Object-property variants conditional on sibling values (use inside vine.object().merge(...)):
vine.group([
  vine.group.if(predicate, { /* properties */ }),
  vine.group.else({ /* properties */ }),  // optional fallback
])

// Distinct primitive/schema types (string vs boolean, etc.):
vine.unionOfTypes([vine.string().url(), vine.boolean()])
```

Modifiers (on `vine.union(...)` only — not on the conditions themselves):

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

## Rule discipline

- The catalog of conditional methods below is the complete union surface. Never invent methods.
- `vine.unionOfTypes` accepts only **distinct** types — passing two of the same type throws. Allowed types: `vine.string`, `vine.boolean`, `vine.number`, `vine.object` / `vine.record`, `vine.array` / `vine.tuple`, `vine.literal`, `vine.nativeFile`.
- Both `vine.union` and `vine.group` require either a `.else(...)` clause or a `.otherwise(...)` callback when the predicates may all miss; otherwise the unmatched case produces an opaque error.

## Methods

### vine.union

- `vine.union([...conditions])` — opens the union.
- `vine.union.if((value, field) => boolean, schema)` — schema used when predicate returns true.
- `vine.union.else(schema)` — fallback when no `if` matches. Must be last.
- `.otherwise((_, field) => field.report(message, code, field))` — chained on the union to report a custom error when no `if` matches and no `.else()` exists.

### vine.group

- `vine.group([...conditions])` — opens the group. Merge into a parent object with `.merge(group)`.
- `vine.group.if((data, field) => boolean, { ...properties })` — properties merged when predicate is true.
- `vine.group.else({ ...properties })` — fallback properties. Must be last.
- `.otherwise((_, field) => field.report(message, code, field))` — same as on `vine.union`.

### vine.unionOfTypes

- `vine.unionOfTypes([schemaA, schemaB, ...])` — value must match exactly one schema's runtime type. No conditionals needed because the types are distinct.
