import vine from '@vinejs/vine'

export const accountPasswordSetupValidator = vine.create({
  newPassword: vine.string().minLength(8).maxLength(32).confirmed({
    as: 'newPasswordConfirmation',
  }),
})
