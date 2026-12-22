import vine from '@vinejs/vine'

export const aeronflyRelayForwardValidator = vine.create({
  method: vine.enum(['GET', 'POST'] as const),
  url: vine.string().trim().maxLength(2048),
  body: vine.record(vine.any()).optional(),
})
