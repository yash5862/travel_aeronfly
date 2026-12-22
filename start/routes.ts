import app from '@adonisjs/core/services/app'
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const SessionController = () => import('#controllers/auth/session_controller')
const AccountPasswordSetupsController = () =>
  import('#controllers/auth/account_password_setups_controller')
const PasswordResetsController = () => import('#controllers/auth/password_resets_controller')
const ProfileController = () => import('#controllers/dashboard/profile_controller')
const TotpController = () => import('#controllers/dashboard/totp_controller')
const TpinController = () => import('#controllers/dashboard/tpin_controller')
const UserSessionsController = () => import('#controllers/dashboard/user_sessions_controller')
const PagesController = () => import('#controllers/pages_controller')
const HealthController = () => import('#controllers/health_controller')
const FlightsController = () => import('#controllers/flights_controller')
const FlightReportsController = () => import('#controllers/reports/flight_reports_controller')
const HotelsController = () => import('#controllers/hotels_controller')
const BusesController = () => import('#controllers/buses_controller')
const TransfersController = () => import('#controllers/transfers_controller')
const InsuranceController = () => import('#controllers/insurance_controller')
const AeronflyRelayForwardsController = () =>
  import('#controllers/aeronfly_relay_forwards_controller')

router.get('/health', [HealthController, 'show']).as('health')
router
  .post('/api/dev/aeronfly-relay/forward', [AeronflyRelayForwardsController, 'store'])
  .as('aeronflyRelay.forward')
router
  .get('/forbidden', ({ inertia }) => inertia.render('errors/forbidden', {}))
  .as('errors.forbidden')

router
  .get('/login/totp-challenge', [SessionController, 'totpChallenge'])
  .as('session.totpChallenge')
router.post('/login/totp-challenge', [SessionController, 'verifyTotp']).as('session.verifyTotp')

router
  .group(() => {
    router.get('/', [SessionController, 'create']).as('session.create')
    router.get('/login', [SessionController, 'create']).as('login')
    router.post('/login', [SessionController, 'store']).as('session.store')
    router.get('/forgot-password', [PasswordResetsController, 'create']).as('passwordReset.create')
    router.post('/forgot-password', [PasswordResetsController, 'store']).as('passwordReset.store')
    router
      .get('/forgot-password/verify', [PasswordResetsController, 'verify'])
      .as('passwordReset.verify')
    router
      .post('/forgot-password/verify/email', [PasswordResetsController, 'verifyEmail'])
      .as('passwordReset.verifyEmail')
    router
      .post('/forgot-password/verify/phone', [PasswordResetsController, 'verifyPhone'])
      .as('passwordReset.verifyPhone')
    router
      .post('/forgot-password/resend/email', [PasswordResetsController, 'resendEmail'])
      .as('passwordReset.resendEmail')
    router
      .post('/forgot-password/resend/phone', [PasswordResetsController, 'resendPhone'])
      .as('passwordReset.resendPhone')
    router.get('/reset-password', [PasswordResetsController, 'edit']).as('passwordReset.edit')
    router.post('/reset-password', [PasswordResetsController, 'update']).as('passwordReset.update')
    router
      .get('/account/set-password/:token', [AccountPasswordSetupsController, 'edit'])
      .as('accountPasswordSetup.edit')
    router
      .post('/account/set-password/:token', [AccountPasswordSetupsController, 'update'])
      .as('accountPasswordSetup.update')
  })
  .use(middleware.guest())

router.post('/logout', [SessionController, 'destroy']).use(middleware.auth()).as('session.destroy')

router
  .group(() => {
    router.get('/dashboard', [PagesController, 'dashboard']).as('dashboard.index')
    router.get('/dashboard/profile', [ProfileController, 'show']).as('dashboard.profile')
    router.put('/dashboard/profile', [ProfileController, 'update']).as('dashboard.profile.update')
    router
      .post('/dashboard/profile/validate.json', [ProfileController, 'validateProfile'])
      .as('dashboard.profile.validate')
    router
      .post('/dashboard/profile/picture', [ProfileController, 'updatePicture'])
      .as('dashboard.profile.picture')
    router
      .get('/dashboard/profile/password', [ProfileController, 'showPassword'])
      .as('dashboard.profile.password')
    router
      .put('/dashboard/profile/password', [ProfileController, 'updatePassword'])
      .as('dashboard.profile.password.update')
    router
      .get('/dashboard/profile/2fa', [TotpController, 'show'])
      .as('dashboard.profile.two_factor')
    router
      .post('/dashboard/profile/2fa/enroll', [TotpController, 'enroll'])
      .as('dashboard.profile.two_factor.enroll')
    router
      .post('/dashboard/profile/2fa/verify', [TotpController, 'verify'])
      .as('dashboard.profile.two_factor.verify')
    router
      .post('/dashboard/profile/2fa/disable', [TotpController, 'disable'])
      .as('dashboard.profile.two_factor.disable')
    router
      .post('/dashboard/profile/2fa/recovery-ack', [TotpController, 'acknowledgeRecoveryCodes'])
      .as('dashboard.profile.two_factor.recovery_ack')
    router.get('/dashboard/profile/tpin', [TpinController, 'show']).as('dashboard.profile.tpin')
    router
      .put('/dashboard/profile/tpin', [TpinController, 'update'])
      .as('dashboard.profile.tpin.update')
    router
      .get('/dashboard/profile/sessions', [UserSessionsController, 'show'])
      .as('dashboard.profile.sessions')
    router
      .delete('/dashboard/profile/sessions/:id', [UserSessionsController, 'destroy'])
      .as('dashboard.profile.sessions.destroy')
    router
      .post('/dashboard/profile/sessions/revoke-others', [UserSessionsController, 'destroyOthers'])
      .as('dashboard.profile.sessions.revokeOthers')
    router
      .get('/bookings', [PagesController, 'bookings'])
      .use(middleware.authorize(['service.flight', 'report.flight.view']))
      .as('bookings.index')
    router
      .get('/bookings/:id', [FlightsController, 'showBooking'])
      .use(middleware.authorize(['service.flight', 'report.flight.view']))
      .as('bookings.show')
    router
      .post('/bookings/:id/reconcile', [FlightsController, 'reconcileBooking'])
      .use(middleware.authorize(['service.flight', 'report.flight.view']))
      .as('bookings.reconcile')
    router
      .post('/bookings/:id/cancellation-charges', [FlightsController, 'cancellationCharges'])
      .use(middleware.authorize(['service.flight', 'report.flight.view']))
      .as('bookings.cancellationCharges')
    router
      .post('/bookings/:id/cancel', [FlightsController, 'cancelBooking'])
      .use(middleware.authorize(['service.flight', 'report.flight.view']))
      .as('bookings.cancel')
    router
      .post('/bookings/:id/cancel-status', [FlightsController, 'cancelStatus'])
      .use(middleware.authorize(['service.flight', 'report.flight.view']))
      .as('bookings.cancelStatus')
    router
      .get('/reports/flights', [FlightReportsController, 'index'])
      .use(middleware.authorize('report.flight.view'))
      .as('reports.flights')
    router
      .get('/reports/flights/export', [FlightReportsController, 'export'])
      .use(middleware.authorize('report.flight.export'))
      .as('reports.flights.export')
    router
      .get('/flights', [FlightsController, 'index'])
      .use(middleware.authorize('service.flight'))
      .as('flights.index')
    router
      .get('/flights/airports.json', [FlightsController, 'airports'])
      .use(middleware.authorize('service.flight'))
      .as('flights.airports')
    router
      .post('/flights/search', [FlightsController, 'store'])
      .use([middleware.authorize('service.flight'), middleware.travelService('flight')])
      .as('flights.search')
    router
      .get('/flights/searches/:id', [FlightsController, 'show'])
      .use(middleware.authorize('service.flight'))
      .as('flights.show')
    router
      .post('/flights/searches/:id/quote', [FlightsController, 'quote'])
      .use([middleware.authorize('service.flight'), middleware.travelService('flight')])
      .as('flights.quote')
    router
      .get('/flights/quotes/:id', [FlightsController, 'showQuote'])
      .use(middleware.authorize('service.flight'))
      .as('flights.quote.show')
    router
      .post('/flights/quotes/:id/checkout', [FlightsController, 'checkout'])
      .use([middleware.authorize('service.flight'), middleware.travelService('flight')])
      .as('flights.checkout')
    router
      .get('/hotels', [HotelsController, 'index'])
      .use(middleware.authorize('service.hotel'))
      .as('hotels.index')
    router
      .post('/hotels/locations', [HotelsController, 'locations'])
      .use([middleware.authorize('service.hotel'), middleware.travelService('hotel')])
      .as('hotels.locations')
    router
      .get('/hotels/locations.json', [HotelsController, 'locationsJson'])
      .use(middleware.authorize('service.hotel'))
      .as('hotels.locationsJson')
    router
      .post('/hotels/search', [HotelsController, 'store'])
      .use([middleware.authorize('service.hotel'), middleware.travelService('hotel')])
      .as('hotels.search')
    router
      .get('/hotels/searches/:id', [HotelsController, 'show'])
      .use(middleware.authorize('service.hotel'))
      .as('hotels.show')
    router
      .post('/hotels/searches/:id/poll', [HotelsController, 'poll'])
      .use([middleware.authorize('service.hotel'), middleware.travelService('hotel')])
      .as('hotels.poll')
    router
      .post('/hotels/searches/:id/rooms', [HotelsController, 'rooms'])
      .use([middleware.authorize('service.hotel'), middleware.travelService('hotel')])
      .as('hotels.rooms')
    router
      .post('/hotels/searches/:id/prebook', [HotelsController, 'preBook'])
      .use([middleware.authorize('service.hotel'), middleware.travelService('hotel')])
      .as('hotels.prebook')
    router
      .post('/hotels/searches/:id/checkout', [HotelsController, 'checkout'])
      .use([middleware.authorize('service.hotel'), middleware.travelService('hotel')])
      .as('hotels.checkout')
    router
      .get('/hotels/bookings/:id', [HotelsController, 'showBooking'])
      .use(middleware.authorize(['service.hotel', 'report.hotel.view']))
      .as('hotels.booking')
    router
      .post('/hotels/bookings/:id/reconcile', [HotelsController, 'reconcile'])
      .use(middleware.authorize(['service.hotel', 'report.hotel.view']))
      .as('hotels.reconcile')
    router
      .post('/hotels/bookings/:id/cancel', [HotelsController, 'cancel'])
      .use(middleware.authorize(['service.hotel', 'report.hotel.view']))
      .as('hotels.cancel')
    router
      .post('/hotels/bookings/:id/cancel-status', [HotelsController, 'cancelStatus'])
      .use(middleware.authorize(['service.hotel', 'report.hotel.view']))
      .as('hotels.cancelStatus')
    router
      .get('/reports/hotels', [HotelsController, 'report'])
      .use(middleware.authorize('report.hotel.view'))
      .as('reports.hotels')
    router
      .get('/buses', [BusesController, 'index'])
      .use(middleware.authorize('service.bus'))
      .as('buses.index')
    router
      .get('/buses/cities.json', [BusesController, 'citiesJson'])
      .use(middleware.authorize('service.bus'))
      .as('buses.cities')
    router
      .post('/buses/search', [BusesController, 'store'])
      .use([middleware.authorize('service.bus'), middleware.travelService('bus')])
      .as('buses.search')
    router
      .get('/buses/searches/:id', [BusesController, 'show'])
      .use(middleware.authorize('service.bus'))
      .as('buses.show')
    router
      .post('/buses/searches/:id/select', [BusesController, 'select'])
      .use([middleware.authorize('service.bus'), middleware.travelService('bus')])
      .as('buses.select')
    router
      .post('/buses/searches/:id/checkout', [BusesController, 'checkout'])
      .use([middleware.authorize('service.bus'), middleware.travelService('bus')])
      .as('buses.checkout')
    router
      .get('/buses/bookings/:id', [BusesController, 'showBooking'])
      .use(middleware.authorize(['service.bus', 'report.bus.view']))
      .as('buses.booking')
    router
      .post('/buses/bookings/:id/reconcile', [BusesController, 'reconcile'])
      .use(middleware.authorize(['service.bus', 'report.bus.view']))
      .as('buses.reconcile')
    router
      .post('/buses/bookings/:id/cancel', [BusesController, 'cancel'])
      .use(middleware.authorize(['service.bus', 'report.bus.view']))
      .as('buses.cancel')
    router
      .post('/buses/bookings/:id/cancel-status', [BusesController, 'cancelStatus'])
      .use(middleware.authorize(['service.bus', 'report.bus.view']))
      .as('buses.cancelStatus')
    router
      .get('/reports/buses', [BusesController, 'report'])
      .use(middleware.authorize('report.bus.view'))
      .as('reports.buses')
    router
      .get('/transfers', [TransfersController, 'index'])
      .use(middleware.authorize('service.transfer'))
      .as('transfers.index')
    router
      .post('/transfers/search', [TransfersController, 'store'])
      .use([middleware.authorize('service.transfer'), middleware.travelService('transfer')])
      .as('transfers.search')
    router
      .get('/transfers/searches/:id', [TransfersController, 'show'])
      .use(middleware.authorize('service.transfer'))
      .as('transfers.show')
    router
      .post('/transfers/searches/:id/checkout', [TransfersController, 'checkout'])
      .use([middleware.authorize('service.transfer'), middleware.travelService('transfer')])
      .as('transfers.checkout')
    router
      .get('/transfers/bookings/:id', [TransfersController, 'showBooking'])
      .use(middleware.authorize(['service.transfer', 'report.transfer.view']))
      .as('transfers.booking')
    router
      .post('/transfers/bookings/:id/reconcile', [TransfersController, 'reconcile'])
      .use(middleware.authorize(['service.transfer', 'report.transfer.view']))
      .as('transfers.reconcile')
    router
      .post('/transfers/bookings/:id/cancel', [TransfersController, 'cancel'])
      .use(middleware.authorize(['service.transfer', 'report.transfer.view']))
      .as('transfers.cancel')
    router
      .post('/transfers/bookings/:id/cancel-status', [TransfersController, 'cancelStatus'])
      .use(middleware.authorize(['service.transfer', 'report.transfer.view']))
      .as('transfers.cancelStatus')
    router
      .get('/reports/transfers', [TransfersController, 'report'])
      .use(middleware.authorize('report.transfer.view'))
      .as('reports.transfers')
    router
      .get('/insurance', [InsuranceController, 'index'])
      .use(middleware.authorize('service.insurance'))
      .as('insurance.index')
    router
      .post('/insurance/search', [InsuranceController, 'store'])
      .use([middleware.authorize('service.insurance'), middleware.travelService('insurance')])
      .as('insurance.search')
    router
      .get('/insurance/searches/:id', [InsuranceController, 'show'])
      .use(middleware.authorize('service.insurance'))
      .as('insurance.show')
    router
      .post('/insurance/searches/:id/checkout', [InsuranceController, 'checkout'])
      .use([middleware.authorize('service.insurance'), middleware.travelService('insurance')])
      .as('insurance.checkout')
    router
      .get('/insurance/bookings/:id', [InsuranceController, 'showBooking'])
      .use(middleware.authorize(['service.insurance', 'report.insurance.view']))
      .as('insurance.booking')
    router
      .post('/insurance/bookings/:id/reconcile', [InsuranceController, 'reconcile'])
      .use(middleware.authorize(['service.insurance', 'report.insurance.view']))
      .as('insurance.reconcile')
    router
      .post('/insurance/bookings/:id/cancel', [InsuranceController, 'cancel'])
      .use(middleware.authorize(['service.insurance', 'report.insurance.view']))
      .as('insurance.cancel')
    router
      .post('/insurance/bookings/:id/cancel-status', [InsuranceController, 'cancelStatus'])
      .use(middleware.authorize(['service.insurance', 'report.insurance.view']))
      .as('insurance.cancelStatus')
    router
      .get('/reports/insurance', [InsuranceController, 'report'])
      .use(middleware.authorize('report.insurance.view'))
      .as('reports.insurance')
  })
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])

await import('#start/routes/members_tree')
await import('#start/routes/members')
await import('#start/routes/employees')
await import('#start/routes/account')
await import('#start/routes/member_ledgers')
await import('#start/routes/admin')
await import('#start/routes/audit')

if (app.inTest) {
  router.get('/__test/boom', () => {
    throw new Error('forced runtime failure')
  })
}
