import { aeronflySupplierStatus } from '#services/aeronfly/aeronfly_client'
import { aeronflyProductStatus } from '#services/aeronfly/product_client'
import type { AeronflyProduct } from '#helpers/aeronfly/host'
import { travelServiceSearchStatus } from '#helpers/travel/service_availability'
import type { TravelService } from '#constants/system/system_setting_keys'

export async function publicFlightSearchSupplier() {
  const supplier = await aeronflySupplierStatus()
  const service = await travelServiceSearchStatus('flight')
  return {
    configured: supplier.configured && service.serviceEnabled,
    hostError: supplier.hostError,
    serviceUnavailable: service.serviceUnavailable,
  }
}

export async function publicProductSearchSupplier(product: AeronflyProduct) {
  const supplier = await aeronflyProductStatus(product)
  const service = await travelServiceSearchStatus(product as TravelService)
  return {
    configured: supplier.configured && service.serviceEnabled,
    hostError: supplier.hostError,
    serviceUnavailable: service.serviceUnavailable,
  }
}
