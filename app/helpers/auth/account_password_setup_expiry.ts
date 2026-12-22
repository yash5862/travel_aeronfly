import env from '#start/env'

/** Hours until account activation / admin reset links expire (default 24). */
export function accountPasswordSetupExpiresInHours() {
  return env.get('ACCOUNT_PASSWORD_SETUP_EXPIRES_IN_HOURS') ?? 24
}
