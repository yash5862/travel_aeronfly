# Vine: file (AdonisJS)

## Declaration

```ts
vine.file({
  size: '2mb',
  extnames: ['jpg', 'jpeg', 'png'],
})
```

AdonisJS-specific adapter for multipart file validation. Validated files arrive in the payload as typed `MultipartFile` instances with helpers like `.moveToDisk(key)`.

Constructor options:

- `size: string` — maximum file size with units (`'2mb'`, `'500kb'`, etc.).
- `extnames: string[]` — allowed extensions (without leading dot).

Modifiers:

- `.nullable()` — allow `null`.
- `.optional()` — allow `undefined`.

Wrap in `vine.array(...)` for multi-file uploads: `vine.array(vine.file({ size, extnames }))`.

## Rule discipline

- No chainable rules. Configure via the constructor options and modifiers only.
- Always pair the validator with `request.validateUsing(...)` so the `MultipartFile` instance reaches the controller typed.
