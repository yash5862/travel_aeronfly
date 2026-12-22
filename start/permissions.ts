import { definePermissions, prefix } from '@adonisplus/permissions'

export const permissions = definePermissions(
  prefix('admin', {
    role: {
      view: 'View roles',
      update: 'Edit role permissions',
      create: 'Create roles',
    },
    permission: {
      view: 'View permission catalog',
      update: 'Override user permissions',
    },
    systemSettings: {
      view: 'View system settings',
      update: 'Edit system settings',
    },
  }),
  prefix('audit', {
    activityLog: { view: 'View activity logs' },
    accountStatus: { view: 'View account status history' },
    flightApiLog: { view: 'View flight supplier API logs' },
  }),
  {
    'member': {
      view: 'View downline members',
      create: 'Create downline members',
      createAdmin: 'Create admin accounts',
      update: 'Edit member profiles',
      delete: 'Delete downline members',
      deactivate: 'Deactivate or reactivate member accounts',
      lock: 'Lock member login',
      unlock: 'Unlock member login',
      reset2fa: 'Reset member 2FA',
      resetTpin: 'Reset member TPIN',
      resendInvite: 'Resend member invite',
      changeRole: "Change a member's role",
      export: 'Export member lists',
    },
    'report.flight': {
      view: 'View flight booking report',
      export: 'Export flight booking report',
    },
    'report.hotel': {
      view: 'View hotel booking report',
    },
    'report.bus': {
      view: 'View bus booking report',
    },
    'report.transfer': {
      view: 'View transfer booking report',
    },
    'report.insurance': {
      view: 'View insurance booking report',
    },
    'report.platformDownline': {
      view: 'View downline wallet and member summary',
      export: 'Export downline detailed volume report',
    },
    'account': {
      view: 'View own ledger',
      load: 'Load own balance (admin)',
      filterType: 'Filter ledger by type',
      viewLockEntries: 'See lock/unlock entries on own ledger',
      transfer: 'Transfer balance to downline',
      revert: 'Revert balance from downline (admin)',
      lock: 'Lock downline balance (admin)',
      unlock: 'Unlock downline balance (admin)',
      favoriteView: 'View ledger favorites',
      favoriteManage: 'Manage ledger favorites',
      downlineView: 'View downline balances',
      viewMemberBalance: 'See balances on member lists',
      viewMemberDownlineSummary: 'View member downline wallet summary',
      viewMemberLedger: 'View any member ledger (admin)',
      exportLedger: 'Export own ledger',
      exportMemberLedger: 'Export member ledger',
    },
    'employee': {
      view: 'View employees',
      create: 'Create employees',
      export: 'Export employee lists',
    },
    'service': {
      flight: 'Use flight booking',
      hotel: 'Use hotel booking',
      bus: 'Use bus booking',
      transfer: 'Use transfer booking',
      insurance: 'Use insurance booking',
    },
  }
)

export type PermissionKey = ReturnType<typeof permissions.keys>[number]
