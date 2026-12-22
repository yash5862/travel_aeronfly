import type { HttpContext } from '@adonisjs/core/http'
import SystemSetting from '#models/system_setting'
import { aeronflySupplierStatus } from '#services/aeronfly/aeronfly_client'
import { currentLaunchReadiness } from '#helpers/launch/current_readiness'
import { aeronflyPublicHost } from '#helpers/aeronfly/public_host'
import { permissions } from '#start/permissions'
import ActivityLogService from '#services/activity/activity_log_service'
import { ActivityActions } from '#constants/activity/activity_actions'
import {
  updateAeronflyRelayValidator,
  updateAeronflySettingsValidator,
  updateSystemSettingsValidator,
  updateTravelServiceValidator,
} from '#validators/admin/system_settings'
import { aeronflyRelayPublicStatus, saveAeronflyRelaySettings } from '#helpers/aeronfly/relay'
import { rupeesToPaise } from '#helpers/money/paise'
import {
  getMinimumAccountBalancePaise,
  MINIMUM_ACCOUNT_BALANCE_KEY,
} from '#helpers/wallet/minimum_account_balance'
import {
  aeronflySlotPublicStatus,
  getActiveAeronflyEnvironment,
  productionCallsAllowed,
  saveAeronflySlotCredentials,
} from '#helpers/aeronfly/credentials'
import { writeSystemSetting } from '#helpers/system/system_settings_store'
import {
  SystemSettingKeys,
  TRAVEL_SERVICE_DISABLE_PRESETS,
  TRAVEL_SERVICES,
  type TravelService,
} from '#constants/system/system_setting_keys'
import {
  listTravelServiceStates,
  setTravelServiceEnabled,
} from '#helpers/travel/service_availability'

async function publicSupplier() {
  const supplier = await aeronflySupplierStatus()
  return {
    configured: supplier.configured,
    host: supplier.host,
    hostError: supplier.hostError,
    hasClientId: supplier.hasClientId,
    hasClientSecret: supplier.hasClientSecret,
  }
}

async function publicLaunch() {
  const launch = await currentLaunchReadiness()
  return {
    ready: launch.ready,
    statusLabel: launch.statusLabel,
    host: aeronflyPublicHost(launch.host),
    hostError: launch.hostError,
    hostIsUat: launch.hostIsUat,
    credentialsPresent: launch.credentialsPresent,
    hasClientId: launch.hasClientId,
    hasClientSecret: launch.hasClientSecret,
    productionBlocked: launch.productionBlocked,
    vendorQuestionsOpen: launch.vendorQuestionsOpen,
    reasons: launch.reasons,
  }
}

export default class SystemSettingsController {
  async edit({ inertia, auth }: HttpContext) {
    const access = await permissions.createAccessFor(auth.getUserOrFail())
    const minimumPaise = await getMinimumAccountBalancePaise()

    return inertia.render('admin/system_settings/edit', {
      canUpdate: access.allows('admin:systemSettings.update'),
      supplier: await publicSupplier(),
      minimumAccountBalancePaise: minimumPaise,
    })
  }

  async launchReadiness({ inertia }: HttpContext) {
    return inertia.render('admin/system_settings/launch_readiness', {
      supplier: await publicSupplier(),
      launch: await publicLaunch(),
    })
  }

  async aeronfly({ inertia, auth }: HttpContext) {
    const access = await permissions.createAccessFor(auth.getUserOrFail())
    return inertia.render('admin/system_settings/aeronfly', {
      canUpdate: access.allows('admin:systemSettings.update'),
      activeEnvironment: await getActiveAeronflyEnvironment(),
      productionLocked: !productionCallsAllowed(),
      uat: await aeronflySlotPublicStatus('uat'),
      production: await aeronflySlotPublicStatus('production'),
      supplier: await publicSupplier(),
      relay: await aeronflyRelayPublicStatus(),
    })
  }

  async updateAeronfly({ request, response, session, auth }: HttpContext) {
    const payload = await request.validateUsing(updateAeronflySettingsValidator)
    const meta: Record<string, unknown> = {}

    if (payload.activeEnvironment) {
      if (payload.activeEnvironment === 'production' && !productionCallsAllowed()) {
        session.flash(
          'error',
          'Production hosts stay blocked until AERONFLY_ALLOW_PRODUCTION is true.'
        )
        return response.redirect().toPath('/admin/system-settings/aeronfly')
      }
      await writeSystemSetting(
        SystemSettingKeys.aeronflyActiveEnvironment,
        payload.activeEnvironment
      )
      meta.activeEnvironment = payload.activeEnvironment
    }

    if (payload.slot) {
      const saved = await saveAeronflySlotCredentials({
        slot: payload.slot,
        clientId: payload.clientId,
        clientSecret: payload.clientSecret,
      })
      meta.slot = payload.slot
      meta.clientIdPresent = saved.clientIdPresent
      meta.clientSecretPresent = saved.clientSecretPresent
    }

    await ActivityLogService.log({
      userId: auth.getUserOrFail().id,
      action: ActivityActions.systemSettingsUpdate,
      description: 'Updated AeronFly credentials',
      meta,
      request,
    })

    session.flash('success', 'AeronFly settings saved.')
    return response.redirect().toPath('/admin/system-settings/aeronfly')
  }

  async updateAeronflyRelay({ request, response, session, auth }: HttpContext) {
    const payload = await request.validateUsing(updateAeronflyRelayValidator)
    try {
      const saved = await saveAeronflyRelaySettings({
        enabled: Boolean(payload.relayEnabled),
        host: payload.relayHost,
        secret: payload.relaySecret,
      })
      await ActivityLogService.log({
        userId: auth.getUserOrFail().id,
        action: ActivityActions.systemSettingsUpdate,
        description: 'Updated AeronFly relay',
        meta: {
          relayEnabled: saved.enabled,
          relayHostPresent: Boolean(saved.host),
          relaySecretPresent: saved.secretConfigured,
        },
        request,
      })
      session.flash('success', 'AeronFly relay settings saved.')
    } catch (error) {
      session.flash(
        'error',
        error instanceof Error ? error.message : 'Relay settings could not be saved.'
      )
    }
    return response.redirect().toPath('/admin/system-settings/aeronfly')
  }

  async travelServices({ inertia, auth }: HttpContext) {
    const access = await permissions.createAccessFor(auth.getUserOrFail())
    return inertia.render('admin/system_settings/travel_services', {
      canUpdate: access.allows('admin:systemSettings.update'),
      services: await listTravelServiceStates(),
      presets: [...TRAVEL_SERVICE_DISABLE_PRESETS],
    })
  }

  async updateTravelService({ params, request, response, session, auth }: HttpContext) {
    const service = params.service as string
    if (!TRAVEL_SERVICES.includes(service as TravelService)) {
      session.flash('error', 'Unknown travel service.')
      return response.redirect().toPath('/admin/system-settings/travel-services')
    }

    const payload = await request.validateUsing(updateTravelServiceValidator)
    if (!payload.enabled && !payload.disabledReason?.trim()) {
      session.flash('error', 'A reason is required to turn a travel service off.')
      return response.redirect().back()
    }

    const state = await setTravelServiceEnabled(
      service as TravelService,
      payload.enabled,
      payload.disabledReason
    )

    await ActivityLogService.log({
      userId: auth.getUserOrFail().id,
      action: ActivityActions.systemSettingsUpdate,
      description: state.enabled
        ? `Enabled travel service ${state.key}`
        : `Disabled travel service ${state.key}`,
      meta: {
        service: state.key,
        enabled: state.enabled,
        reason: state.disabledReason,
      },
      request,
    })

    session.flash('success', `${state.label} is now ${state.enabled ? 'On' : 'Off'}.`)
    return response.redirect().back()
  }

  async update({ request, response, session, auth }: HttpContext) {
    const payload = await request.validateUsing(updateSystemSettingsValidator)
    if (payload.minimumAccountBalanceRupees !== undefined) {
      const paise = rupeesToPaise(payload.minimumAccountBalanceRupees) ?? 0
      await SystemSetting.updateOrCreate(
        { key: MINIMUM_ACCOUNT_BALANCE_KEY },
        { value: String(Math.max(0, paise)) }
      )
    }

    await ActivityLogService.log({
      userId: auth.getUserOrFail().id,
      action: ActivityActions.systemSettingsUpdate,
      description: 'Updated system settings',
      request,
    })

    session.flash('success', 'System settings saved.')
    return response.redirect().toPath('/admin/system-settings')
  }
}
