import vine from '@vinejs/vine'

const uniqueUserContactFilter = (column: 'email' | 'phone') => ({
  table: 'users' as const,
  column,
  filter: (
    db: { whereNot: (columnName: string, value: number) => unknown },
    _value: unknown,
    field: { meta?: { userId?: number } }
  ) => {
    const exceptId = field.meta?.userId
    if (typeof exceptId === 'number') {
      db.whereNot('id', exceptId)
    }
  },
})

export const updateMemberProfileValidator = vine.create({
  fullName: vine.string().trim().maxLength(120).nullable().optional(),
  email: vine.string().trim().email().unique(uniqueUserContactFilter('email')).optional(),
  phone: vine
    .string()
    .trim()
    .fixedLength(10)
    .regex(/^\d{10}$/)
    .unique(uniqueUserContactFilter('phone'))
    .optional(),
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

export const updateRolePermissionsValidator = vine.create({
  permissions: vine.array(vine.string()),
})

export const resetTpinValidator = vine.create({
  newTpin: vine
    .string()
    .fixedLength(4)
    .regex(/^\d{4}$/),
})

export const updateMemberParentValidator = vine.create({
  parentId: vine.number().positive(),
})

export const updateMemberRoleValidator = vine.create({
  roleSlug: vine.enum(['super_distributor', 'master_distributor', 'distributor', 'retailer']),
})

export const userPermissionsValidator = vine.create({
  granted: vine.array(vine.string()).optional(),
  denied: vine.array(vine.string()).optional(),
})
