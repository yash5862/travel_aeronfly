import { test } from '@japa/runner'
import { formatPaise, formatRupeesDecimal, rupeesToPaise } from '#helpers/money/paise'

test.group('Paise', () => {
  test('converts vendor rupees to integer paise', ({ assert }) => {
    assert.equal(rupeesToPaise(7116), 711600)
    assert.equal(rupeesToPaise('7852'), 785200)
    assert.equal(rupeesToPaise(100.5), 10050)
    assert.equal(rupeesToPaise('100.50'), 10050)
    assert.equal(formatPaise(711600), '₹7,116.00')
    assert.equal(formatRupeesDecimal(711600), '7116.00')
  })
})
