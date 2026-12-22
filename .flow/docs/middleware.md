# Middleware

## Contents

Read when creating, registering, or applying HTTP middleware in `start/kernel.ts`.

- Choosing between server, router, and named middleware
- Registering middleware in the correct stack
- Writing a middleware class with `handle(ctx, next, options?)`
- Passing typed options to named middleware
- Running logic before or after `await next()`
- Injecting services into middleware constructors
- Adding request-scoped properties to `HttpContext` from middleware

## Recommended Defaults

- Scaffold middleware via `node ace make:middleware <Name>`. Keep one default-exported class per file at `app/middleware/<name>_middleware.ts`.
- Register the global exception handler in `start/kernel.ts` via `server.errorHandler(() => import('#exceptions/handler'))`.
- Use `server.use([...])` for middleware that must run on every HTTP request, even when no route matches.
- Use `router.use([...])` for middleware that should run only after a route matches.
- Use `export const middleware = router.named({ ... })` for route- or group-level middleware applied explicitly via `.use(...)`.
- Import the middleware file lazily in `start/kernel.ts` via `() => import('#middleware/<name>_middleware')`.
- Type middleware handlers with `HttpContext` first and `NextFn` second.
- Keep the default shape `async handle(ctx: HttpContext, next: NextFn, options?)`.
- Put pre-handler logic before `await next()`. Put post-handler logic after `await next()`.
- Return `next()` after post-handler logic completes. Return an HTTP response early only when the middleware intentionally terminates the request.
- Use constructor injection with `@inject()` when the middleware needs a service dependency.
- Type named-middleware options explicitly and pass them as the third `handle(...)` parameter.
- Add custom `HttpContext` properties only for request-scoped data downstream code genuinely needs. Assign them in middleware that runs before every consumer.

## Valid Alternatives

- Destructure `HttpContext` in `handle(...)` when the middleware only needs a few properties.
- Keep the full `ctx` reference when the middleware touches several request-scoped APIs.
- Apply named middleware to a route group when several routes share the same gate.
- Use a router middleware instead of named middleware when the logic should run on every matched route and never needs per-route options.

## Avoid By Default

- Do not put matched-route-only logic in `server.use([...])` — `router.use([...])` or named middleware.
- Do not register route-specific gates in `router.use([...])` — named middleware.
- Do not make middleware configuration implicit through global mutable state — typed named-middleware options.
- Do not attach custom `HttpContext` properties from narrow named middleware and then assume they exist app-wide — assign them in broader middleware or guard usage carefully.
- Do not catch and reshape exceptions inside ordinary middleware — throw and let the global exception handler convert them.
- Do not do response-payload reshaping in generic middleware by default — keep response contracts in controllers, transformers, response docs, or typed exceptions.

## Invalid Patterns

- Do not inject dependencies as extra `handle(...)` parameters — middleware DI is constructor-only.
- Do not register middleware classes directly in `start/kernel.ts` — lazy-import them with `() => import(...)`.
- Do not define named middleware inline in `start/routes.ts` — register them in `start/kernel.ts` and import `{ middleware }` from `#start/kernel`.

## Recipes

### Generate a middleware file

```bash
node ace make:middleware LogRequests
```

### Register a server middleware

Use server middleware for logic that must run on every request, including 404s.

```ts title="start/kernel.ts"
import router from '@adonisjs/core/services/router'
import server from '@adonisjs/core/services/server'

server.errorHandler(() => import('#exceptions/handler'))

server.use([
  () => import('#middleware/log_requests_middleware'),
  () => import('@adonisjs/static/static_middleware'),
])

router.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
])
```

### Register a router middleware

Use router middleware for logic that should run only after a route matches.

```ts title="start/kernel.ts"
import router from '@adonisjs/core/services/router'
import server from '@adonisjs/core/services/server'

server.errorHandler(() => import('#exceptions/handler'))

server.use([
  () => import('@adonisjs/static/static_middleware'),
])

router.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
  () => import('#middleware/load_request_tenant_middleware'),
])
```

### Register a named middleware

```ts title="start/kernel.ts"
import router from '@adonisjs/core/services/router'
import server from '@adonisjs/core/services/server'

server.errorHandler(() => import('#exceptions/handler'))

server.use([
  () => import('@adonisjs/static/static_middleware'),
])

router.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
])

export const middleware = router.named({
  verifiedAccount: () => import('#middleware/verified_account_middleware'),
})
```

### Apply named middleware to one route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

router
  .get('/settings/billing', [controllers.BillingSettings, 'show'])
  .use(middleware.verifiedAccount())
```

### Pass typed options to named middleware

```ts title="types/cache.ts"
export type CacheHeadersOptions = {
  maxAge: number
  visibility: 'public' | 'private'
}
```

```ts title="app/middleware/cache_headers_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { CacheHeadersOptions } from '#types/cache'

export default class CacheHeadersMiddleware {
  async handle(
    { response }: HttpContext,
    next: NextFn,
    options: CacheHeadersOptions
  ) {
    await next()

    response.header(
      'Cache-Control',
      `${options.visibility}, max-age=${options.maxAge}`
    )
  }
}
```

```ts title="start/kernel.ts"
import router from '@adonisjs/core/services/router'

export const middleware = router.named({
  cacheHeaders: () => import('#middleware/cache_headers_middleware'),
})
```

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

router
  .get('/docs', async () => {
    return { section: 'guides' }
  })
  .use(middleware.cacheHeaders({ maxAge: 300, visibility: 'public' }))
```

### Run logic before and after `await next()`

```ts title="app/middleware/log_requests_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import string from '@adonisjs/core/helpers/string'

export default class LogRequestsMiddleware {
  async handle({ request, response, logger }: HttpContext, next: NextFn) {
    const startTime = process.hrtime()

    await next()

    const duration = process.hrtime(startTime)
    logger.info(
      '%s %s -> %s (%s)',
      request.method(),
      request.url(),
      response.getStatus(),
      string.prettyHrTime(duration)
    )
  }
}
```

### Inject a service into a middleware constructor

```ts title="app/middleware/rate_limit_middleware.ts"
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import RateLimitService from '#services/rate_limit_service'

@inject()
export default class RateLimitMiddleware {
  constructor(protected rateLimitService: RateLimitService) {}

  async handle({ request }: HttpContext, next: NextFn) {
    await this.rateLimitService.assertAllowed(request.ip())

    return next()
  }
}
```

### Add a request-scoped property to `HttpContext`

Augment the type in the same file as the assignment so downstream code sees the property.

```ts title="app/middleware/load_request_tenant_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import Tenant from '#models/tenant'

declare module '@adonisjs/core/http' {
  interface HttpContext {
    tenant: Tenant
  }
}

export default class LoadRequestTenantMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const subdomain = ctx.request.hostname().split('.')[0]
    ctx.tenant = await Tenant.findByOrFail('subdomain', subdomain)

    return next()
  }
}
```
