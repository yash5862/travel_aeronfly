import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { resolveAeronflyCredentials } from '#helpers/aeronfly/credentials'
import { activeLaunchFlightBaseUrl } from '#helpers/aeronfly/active_host'
import {
  evaluateLaunchReadiness,
  VENDOR_ANSWERS_RELATIVE_PATH,
  vendorAnswersPresent,
  type LaunchReadiness,
} from '#helpers/launch/readiness'

export async function currentLaunchReadiness(): Promise<LaunchReadiness> {
  const credentials = await resolveAeronflyCredentials()
  return evaluateLaunchReadiness({
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
    baseUrl: await activeLaunchFlightBaseUrl(),
    allowProduction: env.get('AERONFLY_ALLOW_PRODUCTION') === true,
    vendorAnswersPresent: vendorAnswersPresent(app.makePath(VENDOR_ANSWERS_RELATIVE_PATH)),
  })
}
