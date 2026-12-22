/**
 * Additive grants for existing databases.
 * Do not put retailer Use keys `service.flight`, `service.hotel`, `service.bus`,
 * `service.transfer`, or `service.insurance` here.
 */
export const RETAILER_USE_PERMISSION_KEYS = [
  'service.flight',
  'service.hotel',
  'service.bus',
  'service.transfer',
  'service.insurance',
] as const

export const PERMISSION_ROLE_GRANTS: Array<{
  roleSlug: string
  permissionKey: string
  note: string
}> = [
  { roleSlug: 'admin', permissionKey: 'audit:flightApiLog.view', note: 'Flight API audit' },
  {
    roleSlug: 'operation_supervisor',
    permissionKey: 'audit:flightApiLog.view',
    note: 'Flight API audit',
  },
  {
    roleSlug: 'finance_manager',
    permissionKey: 'audit:flightApiLog.view',
    note: 'Flight API audit',
  },
  { roleSlug: 'retailer', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'distributor', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'master_distributor', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'super_distributor', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'admin', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'operation_supervisor', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'finance_manager', permissionKey: 'report.flight.view', note: 'Flight reports' },
  { roleSlug: 'distributor', permissionKey: 'report.flight.export', note: 'Flight reports' },
  { roleSlug: 'master_distributor', permissionKey: 'report.flight.export', note: 'Flight reports' },
  { roleSlug: 'super_distributor', permissionKey: 'report.flight.export', note: 'Flight reports' },
  { roleSlug: 'admin', permissionKey: 'report.flight.export', note: 'Flight reports' },
  {
    roleSlug: 'operation_supervisor',
    permissionKey: 'report.flight.export',
    note: 'Flight reports',
  },
  { roleSlug: 'finance_manager', permissionKey: 'report.flight.export', note: 'Flight reports' },
  { roleSlug: 'retailer', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'distributor', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'master_distributor', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'super_distributor', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'admin', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'operation_supervisor', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'finance_manager', permissionKey: 'report.hotel.view', note: 'Hotel reports' },
  { roleSlug: 'retailer', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'distributor', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'master_distributor', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'super_distributor', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'admin', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'operation_supervisor', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'finance_manager', permissionKey: 'report.bus.view', note: 'Bus reports' },
  { roleSlug: 'retailer', permissionKey: 'report.transfer.view', note: 'Transfer reports' },
  { roleSlug: 'distributor', permissionKey: 'report.transfer.view', note: 'Transfer reports' },
  {
    roleSlug: 'master_distributor',
    permissionKey: 'report.transfer.view',
    note: 'Transfer reports',
  },
  {
    roleSlug: 'super_distributor',
    permissionKey: 'report.transfer.view',
    note: 'Transfer reports',
  },
  { roleSlug: 'admin', permissionKey: 'report.transfer.view', note: 'Transfer reports' },
  {
    roleSlug: 'operation_supervisor',
    permissionKey: 'report.transfer.view',
    note: 'Transfer reports',
  },
  { roleSlug: 'finance_manager', permissionKey: 'report.transfer.view', note: 'Transfer reports' },
  { roleSlug: 'retailer', permissionKey: 'report.insurance.view', note: 'Insurance reports' },
  { roleSlug: 'distributor', permissionKey: 'report.insurance.view', note: 'Insurance reports' },
  {
    roleSlug: 'master_distributor',
    permissionKey: 'report.insurance.view',
    note: 'Insurance reports',
  },
  {
    roleSlug: 'super_distributor',
    permissionKey: 'report.insurance.view',
    note: 'Insurance reports',
  },
  { roleSlug: 'admin', permissionKey: 'report.insurance.view', note: 'Insurance reports' },
  {
    roleSlug: 'operation_supervisor',
    permissionKey: 'report.insurance.view',
    note: 'Insurance reports',
  },
  {
    roleSlug: 'finance_manager',
    permissionKey: 'report.insurance.view',
    note: 'Insurance reports',
  },
]
