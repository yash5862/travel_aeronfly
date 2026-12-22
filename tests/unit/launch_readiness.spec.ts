import { test } from '@japa/runner'
import { AERONFLY_UAT_FLIGHT_BASE } from '#helpers/aeronfly/host'
import {
  evaluateLaunchReadiness,
  formatLaunchReadinessReport,
  vendorAnswersPresent,
} from '#helpers/launch/readiness'

test.group('Launch readiness', () => {
  test('fails closed when AeronFly credentials are missing', ({ assert }) => {
    const readiness = evaluateLaunchReadiness({
      clientId: '',
      clientSecret: '',
      baseUrl: AERONFLY_UAT_FLIGHT_BASE,
      allowProduction: false,
      vendorAnswersPresent: true,
    })

    assert.isFalse(readiness.ready)
    assert.equal(readiness.statusLabel, 'Not ready')
    assert.isFalse(readiness.credentialsPresent)
    assert.include(readiness.reasons, 'AeronFly credentials are missing.')
    assert.include(formatLaunchReadinessReport(readiness), 'Result: NOT READY')
    assert.notInclude(formatLaunchReadinessReport(readiness), 'test-secret')
  })

  test('fails closed when the production host is blocked', ({ assert }) => {
    const readiness = evaluateLaunchReadiness({
      clientId: 'issued-client',
      clientSecret: 'issued-secret',
      baseUrl: 'https://api.aeronfly.travel/api/serviceapi-prod/api/flight',
      allowProduction: false,
      vendorAnswersPresent: true,
    })

    assert.isFalse(readiness.ready)
    assert.isNull(readiness.host)
    assert.isTrue(readiness.productionBlocked)
    assert.include(
      readiness.hostError ?? '',
      'AeronFly production host is blocked until production settings are confirmed in writing.'
    )
    assert.notInclude(formatLaunchReadinessReport(readiness), 'issued-secret')
  })

  test('keeps UAT with credentials not launch-ready while vendor questions are open', ({
    assert,
  }) => {
    const readiness = evaluateLaunchReadiness({
      clientId: 'issued-client',
      clientSecret: 'issued-secret',
      baseUrl: AERONFLY_UAT_FLIGHT_BASE,
      allowProduction: false,
      vendorAnswersPresent: false,
    })

    assert.isFalse(readiness.ready)
    assert.isTrue(readiness.credentialsPresent)
    assert.isTrue(readiness.hostIsUat)
    assert.equal(readiness.host, AERONFLY_UAT_FLIGHT_BASE)
    assert.isTrue(readiness.vendorQuestionsOpen)
    assert.include(readiness.reasons, 'Vendor open questions are unanswered.')
  })

  test('treats vendor questions as open when the answers file is missing', ({ assert }) => {
    assert.isFalse(vendorAnswersPresent('/tmp/latrix-travel-missing-vendor-answers.md'))
  })
})
