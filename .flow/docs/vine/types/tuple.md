# Vine: tuple

## Declaration

```ts
vine.tuple([vine.number(), vine.number()])
```

Validates a fixed-length array where each position has a specific type. Extra elements are dropped from the output unless `.allowUnknownProperties()` is chained.

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.
- `.allowUnknownProperties()` — copy extra (beyond declared positions) input elements into the output.

## Rule discipline

- The position list IS the validation. No per-rule chains beyond modifiers.
- Each position can be any Vine type (including `vine.object({...})`, `vine.union([...])`).
