# HTTP Context

## Contents

Read when working with `HttpContext` itself.

- Typing handlers and services with the request context
- Reading request-scoped framework data
- Injecting or retrieving the current context
- Extending the context with custom properties
- Constructing a context in tests or outside an app

## Recommended Defaults

- Treat `HttpContext` as request-scoped. Never share it across requests.
- Import the type via `import type { HttpContext } from '@adonisjs/core/http'`.
- Type controller actions with `HttpContext` as the first parameter.
- Type middleware handlers with `HttpContext` first and `NextFn` from `@adonisjs/core/types/http` second.
- Destructure only the properties the handler needs (`{ request, response, params }`).
- Always-available core properties:
  - `request` — incoming `HttpRequest`.
  - `response` — outgoing `HttpResponse`.
  - `params` — parsed route params; values are strings unless a route matcher casts them.
  - `route` — matched route definition; `undefined` when no route matched.
  - `logger` — request-scoped logger that auto-includes the request id.
- Optional-package properties exist only when the package is installed and registered: `session` (`@adonisjs/session`), `auth` (`@adonisjs/auth`), `view` (`@adonisjs/edge`), `inertia` (`@adonisjs/inertia`), `bouncer` (`@adonisjs/bouncer`), `i18n` (`@adonisjs/i18n`).
- Project scaffolding may attach more: `containerResolver` (request-scoped IoC resolver) and `serialize` (added by `providers/api_provider.ts` on API and Inertia stacks).
- Pass `HttpContext` to services explicitly through constructor or method injection.
- Use class-level `@inject()` when several methods of a service consume `HttpContext`.
- Use method-level `@inject()` when only one method needs it.
- Reach for async local storage (`HttpContext.getOrFail()`) only when the call site cannot accept `HttpContext` as a parameter.
- Enable async local storage via `useAsyncLocalStorage: true` in `config/app.ts`.
- Augment the `HttpContext` interface via TypeScript module augmentation when adding custom request-scoped data (e.g., a resolved tenant). Assign in middleware that runs before any consumer.
- Use `ctx.logger` for request-scoped logging — entries auto-include the request id.
- Use `testUtils.createHttpContext()` from `@adonisjs/core/services/test_utils` for app tests. The dummy context has no matched route, so `ctx.route` and `ctx.params` may be `undefined`.
- Construct contexts outside an AdonisJS app (package code, scripts) via `HttpContextFactory` from `@adonisjs/core/factories/http`.

## Valid Alternatives

- Keep the whole `ctx` reference when several properties are needed and destructuring would add noise.
- Pass `HttpContext` through ordinary function parameters when dependency injection would be excessive.
- Resolve request-scoped classes via `ctx.containerResolver` when explicit control over resolution is required.
- Return a value directly from a route handler or controller action (without `ctx.response`) when the response needs no header, status, or cookie work.

## Avoid By Default

- Do not keep the whole `ctx` when only one or two properties are needed — destructure (`{ request, response }`).
- Do not reach for async local storage in ordinary controller / middleware / service code — pass or inject `HttpContext`.
- Do not attach ad hoc properties to `HttpContext` for data that can stay local — keep it local.
- Do not treat optional-package properties as universally available — confirm the package is registered.

## Invalid Patterns

- Do not assume `ctx.route` is always defined — guard before reading; it is `undefined` when no route matched.
- Do not assume `ctx.params` values are numbers — they are strings unless cast by a route matcher.
- Do not call `HttpContext.getOrFail()` from code paths that may run outside an HTTP request (CLI, jobs, queue workers) — accept `HttpContext` as an argument.
- Do not use global mutable state as a substitute for request-scoped `HttpContext` — global state leaks between concurrent requests.
- Do not add custom context properties without TypeScript module augmentation — augment the interface so the type stays accurate.

## Recipes

### Read request-scoped data in a route handler

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.get('/posts/:id', async ({ params, request, response }) => {
  const include = request.qs().include

  return response.json({
    id: params.id,
    include,
  })
})
```

### Type a controller action with `HttpContext`

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async show({ params, response }: HttpContext) {
    return response.json({ id: params.id })
  }
}
```

### Type a middleware handler with `HttpContext`

```ts title="app/middleware/log_request_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class LogRequestMiddleware {
  async handle({ request, logger }: HttpContext, next: NextFn) {
    logger.info(`${request.method()} ${request.url()}`)
    await next()
  }
}
```

### Inject `HttpContext` into a service

```ts title="app/services/post_service.ts"
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

@inject()
export default class PostService {
  constructor(protected ctx: HttpContext) {}

  async currentUserId() {
    return this.ctx.auth.user?.id
  }
}
```

### Enable async local storage

```ts title="config/app.ts"
import { defineConfig } from '@adonisjs/core/http'

export const http = defineConfig({
  useAsyncLocalStorage: true,
})
```

### Read `HttpContext` from async local storage

```ts title="app/services/analytics_service.ts"
import { HttpContext } from '@adonisjs/core/http'

export default class AnalyticsService {
  trackEvent(eventName: string) {
    const ctx = HttpContext.getOrFail()

    ctx.logger.info({
      event: eventName,
      userId: ctx.auth.user?.id,
      ip: ctx.request.ip(),
    })
  }
}
```

### Add a custom property to `HttpContext`

Augment the interface in the same file as the assignment so the type stays accurate.

```ts title="app/middleware/identify_tenant_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import Tenant from '#models/tenant'

declare module '@adonisjs/core/http' {
  interface HttpContext {
    tenant: Tenant
  }
}

export default class IdentifyTenantMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const subdomain = ctx.request.hostname().split('.')[0]
    ctx.tenant = await Tenant.findByOrFail('subdomain', subdomain)

    await next()
  }
}
```

### Create a dummy context in tests

```ts title="tests/functional/posts.spec.ts"
import testUtils from '@adonisjs/core/services/test_utils'

const ctx = testUtils.createHttpContext()
```

### Create a context outside an AdonisJS app

```ts title="scripts/example.ts"
import { HttpContextFactory } from '@adonisjs/core/factories/http'

const ctx = new HttpContextFactory().create()
```
