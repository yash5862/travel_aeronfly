import type User from '#models/user'

export async function canViewAllBookings(user: User): Promise<boolean> {
  await user.load('roles')
  const staff = user.roles.some((role) => role.roleType === 'staff' || role.roleType === 'employee')
  const permissions = await user.getPermissions()
  return staff && permissions.includes('report.flight.view')
}

export async function canReconcileBooking(
  user: User,
  booking: { userId: number | null; status: string }
): Promise<boolean> {
  if (booking.status !== 'awaiting') {
    return false
  }
  if (await canViewAllBookings(user)) {
    return true
  }
  const permissions = await user.getPermissions()
  return booking.userId === user.id && permissions.includes('service.flight')
}

export async function canCancelBooking(
  user: User,
  booking: { userId: number | null; status: string }
): Promise<boolean> {
  if (booking.status !== 'ticketed') {
    return false
  }
  const permissions = await user.getPermissions()
  return booking.userId === user.id && permissions.includes('service.flight')
}

export async function canPollCancelStatus(
  user: User,
  booking: { userId: number | null; status: string }
): Promise<boolean> {
  if (booking.status !== 'cancel_pending') {
    return false
  }
  if (await canViewAllBookings(user)) {
    return true
  }
  const permissions = await user.getPermissions()
  return booking.userId === user.id && permissions.includes('service.flight')
}
