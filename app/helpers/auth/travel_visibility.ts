import type User from '#models/user'

export async function canViewProductBookings(user: User, reportKey: string): Promise<boolean> {
  await user.load('roles')
  const staff = user.roles.some((role) => role.roleType === 'staff' || role.roleType === 'employee')
  const permissions = await user.getPermissions()
  return staff && permissions.includes(reportKey)
}

export async function canReconcileProductBooking(
  user: User,
  booking: { userId: number | null; status: string },
  useKey: string,
  reportKey: string
): Promise<boolean> {
  if (booking.status !== 'awaiting') {
    return false
  }
  if (await canViewProductBookings(user, reportKey)) {
    return true
  }
  const permissions = await user.getPermissions()
  return booking.userId === user.id && permissions.includes(useKey)
}

export async function canCancelProductBooking(
  user: User,
  booking: { userId: number | null; status: string },
  useKey: string
): Promise<boolean> {
  if (booking.status !== 'confirmed') {
    return false
  }
  const permissions = await user.getPermissions()
  return booking.userId === user.id && permissions.includes(useKey)
}

export async function canPollProductCancel(
  user: User,
  booking: { userId: number | null; status: string },
  useKey: string,
  reportKey: string
): Promise<boolean> {
  if (booking.status !== 'cancel_pending') {
    return false
  }
  if (await canViewProductBookings(user, reportKey)) {
    return true
  }
  const permissions = await user.getPermissions()
  return booking.userId === user.id && permissions.includes(useKey)
}
