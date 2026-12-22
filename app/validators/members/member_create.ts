import vine from '@vinejs/vine'

const email = () => vine.string().trim().toLowerCase().email().maxLength(254)
const indianPhone = () =>
  vine
    .string()
    .trim()
    .fixedLength(10)
    .regex(/^\d{10}$/)

export const memberCreateValidator = vine.create({
  roleSlug: vine.string(),
  fullName: vine.string().trim().minLength(1).maxLength(120),
  email: email().unique({ table: 'users', column: 'email' }),
  phone: indianPhone().unique({ table: 'users', column: 'phone' }),
  canCreateAdmin: vine
    .boolean()
    .optional()
    .transform((value) => value ?? false),
})

export const memberCreateValidateValidator = vine.create({
  email: email().optional(),
  phone: indianPhone().optional(),
})
