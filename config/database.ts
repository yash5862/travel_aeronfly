import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { defineConfig } from '@adonisjs/lucid'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

function resolveDefaultConnection(): 'sqlite' | 'pg' {
  const raw = env.get('DB_CONNECTION')
  if (raw === 'sqlite' || raw === 'pg') {
    return raw
  }
  return process.env.NODE_ENV === 'production' ? 'pg' : 'sqlite'
}

function sqliteDatabaseFilename(filename: string) {
  const path = app.tmpPath(filename)
  mkdirSync(dirname(path), { recursive: true })
  return path
}

const dbConfig = defineConfig({
  connection: resolveDefaultConnection(),

  connections: {
    sqlite: {
      client: 'better-sqlite3',
      connection: {
        filename: sqliteDatabaseFilename(
          process.env.NODE_ENV === 'test' ? 'test.sqlite3' : 'db.sqlite3'
        ),
      },
      useNullAsDefault: true,
      pool: {
        min: 1,
        max: 1,
        afterCreate(
          conn: { pragma: (statement: string) => unknown },
          done: (error?: Error) => void
        ) {
          conn.pragma('busy_timeout = 15000')
          done()
        },
      },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
    },

    pg: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST', '127.0.0.1'),
        port: env.get('DB_PORT', 5432),
        user: env.get('DB_USER', 'latrix_travel'),
        password: env.get('DB_PASSWORD', ''),
        database: env.get('DB_DATABASE', 'latrix_travel'),
      },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      debug: app.inDev,
    },
  },
})

export default dbConfig
