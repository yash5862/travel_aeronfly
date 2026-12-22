import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  APP_DISPLAY_NAME: Env.schema.string.optional(),
  ACCOUNT_PASSWORD_SETUP_EXPIRES_IN_HOURS: Env.schema.number.optional(),

  DB_CONNECTION: Env.schema.enum.optional(['sqlite', 'pg'] as const),
  DB_HOST: Env.schema.string.optional({ format: 'host' }),
  DB_PORT: Env.schema.number.optional(),
  DB_USER: Env.schema.string.optional(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string.optional(),

  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory'] as const),

  AERONFLY_BASE_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  AERONFLY_HOTEL_BASE_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  AERONFLY_BUS_BASE_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  AERONFLY_TRANSFER_BASE_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  AERONFLY_INSURANCE_BASE_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  AERONFLY_CLIENT_ID: Env.schema.string.optional(),
  AERONFLY_CLIENT_SECRET: Env.schema.secret.optional(),
  AERONFLY_PRODUCTION_CLIENT_ID: Env.schema.string.optional(),
  AERONFLY_PRODUCTION_CLIENT_SECRET: Env.schema.secret.optional(),
  AERONFLY_ALLOW_PRODUCTION: Env.schema.boolean.optional(),
  AERONFLY_RELAY_SECRET: Env.schema.secret.optional(),
  STAGING_BOOTSTRAP_EMAIL: Env.schema.string.optional(),
  STAGING_BOOTSTRAP_PASSWORD: Env.schema.secret.optional(),
})
