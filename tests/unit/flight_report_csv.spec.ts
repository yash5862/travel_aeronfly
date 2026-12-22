import { test } from '@japa/runner'
import { flightReportCsv } from '#services/reports/flight_report_service'

test.group('Flight report CSV', () => {
  test('writes rupee amounts and quoted cells', ({ assert }) => {
    const csv = flightReportCsv([
      {
        id: 1,
        reference: 'TKT-1',
        route: 'DEL-BOM',
        status: 'ticketed',
        amount: '₹7,116.00',
        amountRupees: '7116.00',
        pnr: 'ABC123',
        createdAt: '2026-12-13T10:00:00.000+05:30',
      },
    ])

    assert.include(csv, 'reference,route,status,amount,pnr,createdAt')
    assert.include(csv, 'TKT-1,DEL-BOM,ticketed,7116.00,ABC123,2026-12-13T10:00:00.000+05:30')
    assert.notInclude(csv, '₹')
  })
})
