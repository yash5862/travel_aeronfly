import vine from '@vinejs/vine'

export const updateProfileValidator = vine.create({
  fullName: vine.string().trim().maxLength(120).nullable(),
  state: vine.string().trim().maxLength(100).nullable(),
  city: vine.string().trim().maxLength(100).nullable(),
  pincode: vine
    .string()
    .trim()
    .fixedLength(6)
    .regex(/^\d{6}$/)
    .nullable(),
  address: vine.string().trim().maxLength(500).nullable(),
})

export const profileValidateValidator = vine.create({
  fullName: vine.string().trim().maxLength(120).nullable().optional(),
  state: vine.string().trim().maxLength(100).nullable().optional(),
  city: vine.string().trim().maxLength(100).nullable().optional(),
  pincode: vine
    .string()
    .trim()
    .fixedLength(6)
    .regex(/^\d{6}$/)
    .nullable()
    .optional(),
  address: vine.string().trim().maxLength(500).nullable().optional(),
})

export const profilePictureValidator = vine.create({
  profilePicture: vine.file({
    size: '2mb',
    extnames: ['jpg', 'jpeg', 'png', 'webp'],
  }),
})

export const changePasswordValidator = vine.create({
  currentPassword: vine.string(),
  newPassword: vine.string().minLength(8).maxLength(32).confirmed({
    as: 'newPasswordConfirmation',
  }),
  revokeOtherSessions: vine
    .boolean()
    .optional()
    .transform((value) => value ?? false),
})

export const totpCodeValidator = vine.create({
  code: vine
    .string()
    .fixedLength(6)
    .regex(/^\d{6}$/),
})

export const passwordConfirmValidator = vine.create({
  currentPassword: vine.string(),
})

export const setupTpinValidator = vine.create({
  newTpin: vine
    .string()
    .fixedLength(4)
    .regex(/^\d{4}$/),
  newTpinConfirmation: vine
    .string()
    .fixedLength(4)
    .regex(/^\d{4}$/),
})

export const updateTpinValidator = vine.create({
  currentTpin: vine
    .string()
    .fixedLength(4)
    .regex(/^\d{4}$/),
  currentPassword: vine.string(),
  newTpin: vine
    .string()
    .fixedLength(4)
    .regex(/^\d{4}$/),
  newTpinConfirmation: vine
    .string()
    .fixedLength(4)
    .regex(/^\d{4}$/),
})
