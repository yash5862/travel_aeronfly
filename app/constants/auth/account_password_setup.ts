export const ACCOUNT_PASSWORD_SETUP_PURPOSES = ['activation', 'admin_reset'] as const

export type AccountPasswordSetupPurpose = (typeof ACCOUNT_PASSWORD_SETUP_PURPOSES)[number]

export const ACCOUNT_PASSWORD_SETUP_PURPOSE_LABELS: Record<AccountPasswordSetupPurpose, string> = {
  activation: 'Account activation',
  admin_reset: 'Password reset',
}
