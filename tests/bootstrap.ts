import { assert } from '@japa/assert'
import app from '@adonisjs/core/services/app'
import type { Config } from '@japa/runner/types'
import { pluginAdonisJS } from '@japa/plugin-adonisjs'
import { apiClient } from '@japa/api-client'
import { sessionApiClient } from '@adonisjs/session/plugins/api_client'
import { authApiClient } from '@adonisjs/auth/plugins/api_client'
import { dbAssertions } from '@adonisjs/lucid/plugins/db'
import testUtils from '@adonisjs/core/services/test_utils'
import { mkdir, unlink } from 'node:fs/promises'
import { blockAeronflyTransportForTests } from '#services/aeronfly/transport'

async function resetTestSqliteFiles() {
  const base = app.tmpPath('test.sqlite3')
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    await unlink(`${base}${suffix}`).catch(() => undefined)
  }
}

export const plugins: Config['plugins'] = [
  assert(),
  apiClient(),
  pluginAdonisJS(app),
  sessionApiClient(app),
  authApiClient(app),
  dbAssertions(app),
]

export const runnerHooks: Required<Pick<Config, 'setup' | 'teardown'>> = {
  setup: [
    async () => {
      await mkdir(app.tmpPath(), { recursive: true })
      await resetTestSqliteFiles()
      await testUtils.db().migrate()
      blockAeronflyTransportForTests()
    },
  ],
  teardown: [],
}

export const configureSuite: Config['configureSuite'] = (suite) => {
  if (['browser', 'functional', 'e2e'].includes(suite.name)) {
    suite.setup(() => testUtils.httpServer().start())
  }

  if (['unit', 'functional'].includes(suite.name)) {
    suite.onGroup((group) => {
      group.each.setup(() => testUtils.db().truncate())
    })
  }
}
