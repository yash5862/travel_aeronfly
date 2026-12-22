import { test } from '@japa/runner'

test.group('Health', () => {
  test('returns ok when the database answers', async ({ client, assert }) => {
    const response = await client.get('/health')
    response.assertStatus(200)
    assert.equal(response.body().status, 'ok')
    assert.equal(response.body().service, 'latrix-travel')
  })

  test('stays public and does not leak secrets', async ({ client, assert }) => {
    const response = await client.get('/health')
    response.assertStatus(200)
    assert.deepEqual(Object.keys(response.body()).sort(), ['service', 'status'])
    const payload = JSON.stringify(response.body())
    assert.notInclude(payload, 'secret')
    assert.notInclude(payload, 'client')
    assert.notInclude(payload, 'AERONFLY')
    assert.notInclude(payload, 'APP_KEY')
  })
})
