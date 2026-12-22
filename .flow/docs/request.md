# Request

## Contents

Read when an action needs request input, request metadata, or request-level identity.

- Validating request data and uploaded files
- Reading route params and request metadata
- Reading server-set cookies
- Configuring client IP and proxy behavior
- Understanding validation-failure behavior across stacks

## Recommended Defaults

- Funnel every request body and any query / header data the route treats as trusted input through `request.validateUsing(<validator>)`. The validator owns runtime safety and TypeScript safety; downstream layers trust the payload.
- Destructure `request` from `HttpContext` in controller actions.
- Validate body, query strings, and user-supplied headers in one validator when the route consumes them as trusted input data. Body fields at the top level. User-supplied headers under a `headers` key in a nested `vine.object(...)`. Other nested keys cover query string or merged data.
- Validate uploaded files via `vine.file(...)` rules. The payload exposes the file as a typed `MultipartFile`.
- Read validated values from the `validateUsing(...)` return payload — body fields at the top level; nested input sources under their declared keys.
- Read route params via `params` on `HttpContext`. Constrain shape via `.where('param', router.matchers.*)` on the route definition. Route params are not validated through `validateUsing`.
- Let `request.validateUsing(...)` throw on failure. The global handler converts via content negotiation:
  - API (JSON): 422 with `{ errors: [{ field, rule, message }] }`.
  - Inertia (React / Vue): redirect back; errors exposed via Inertia shared state.
  - Hypermedia (Edge): redirect back; errors flashed to the session.
- Read framework metadata directly:
  - `request.id()` — log/trace correlation. Sourced from `X-Request-Id` when present, otherwise generated.
  - `request.ip()` — client IP (honors `trustProxy`).
  - `request.ips()` — proxy chain.
  - `request.method()` / `request.url()` / `request.completeUrl()`.
- Read server-set cookies directly:
  - `request.encryptedCookie(name, default?)` for sensitive values (auth state, identifiers).
  - `request.cookie(name, default?)` for signed non-sensitive values.
  - `request.plainCookie(name, default?)` only for unsigned, unencrypted values.
- Signing and encryption keys come from `app.appKey`. Rotating the key invalidates every signed and encrypted cookie set before the rotation.
- Configure `trustProxy` in `config/app.ts` when the app sits behind a reverse proxy or load balancer, so `request.ip()` reads the real client IP from `X-Forwarded-*` only for trusted proxies. Accepts any value `proxy-addr` supports.
- Configure a custom `getIp(request)` callback in `config/app.ts` when a CDN supplies the real IP in a non-default header (e.g., Cloudflare's `CF-Connecting-IP`). Return `undefined` to fall back to default extraction.

## Valid Alternatives

- Use `request.param(key, defaultValue?)` to read a single route param when not destructuring `params` from `HttpContext`.

## Avoid By Default

- Do not read form / JSON body fields or trusted query / header payloads ad hoc (`request.all()`, `request.body()`, `request.only(...)`, `request.except(...)`, `request.header(...)`, or wide `request.input(...)` reads) — `request.validateUsing(<validator>)`. For narrow URL-state reads like pagination, follow the topic doc's `request.input(...)` recipe.
- Do not validate uploads via inline `request.file('key', { size, extnames })` options — declare `vine.file(...)` inside the validator.
- Do not wrap `request.validateUsing(...)` in `try`/`catch` — the global handler converts failures via content negotiation.

## Invalid Patterns

None.

## Recipes

### Validate the request body

```ts title="app/validators/post.ts"
import vine from '@vinejs/vine'

export const createPostValidator = vine.create({
  title: vine.string(),
  body: vine.string(),
  publishedAt: vine.date(),
})
```

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { createPostValidator } from '#validators/post'

export default class PostsController {
  async store({ request }: HttpContext) {
    const payload = await request.validateUsing(createPostValidator)

    // payload.title, payload.body, payload.publishedAt — fully typed
  }
}
```

### Validate query strings and headers in one validator

```ts title="app/validators/user.ts"
import vine from '@vinejs/vine'

export const listUsersValidator = vine.create({
  filters: vine.object({
    page: vine.number().optional(),
    limit: vine.number().optional(),
  }),
  headers: vine.object({
    'x-api-key': vine.string(),
  }),
})
```

```ts title="app/controllers/users_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { listUsersValidator } from '#validators/user'

export default class UsersController {
  async index({ request, params }: HttpContext) {
    const payload = await request.validateUsing(listUsersValidator)

    // payload.filters.page         (query string)
    // payload.headers['x-api-key'] (header)
    // params.<name>                (route params)
  }
}
```

### Validate an uploaded file

```ts title="app/validators/avatar.ts"
import vine from '@vinejs/vine'

export const uploadAvatarValidator = vine.create({
  avatar: vine.file({
    size: '2mb',
    extnames: ['jpg', 'png', 'jpeg'],
  }),
})
```

```ts title="app/controllers/avatars_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { uploadAvatarValidator } from '#validators/avatar'

export default class AvatarsController {
  async store({ request }: HttpContext) {
    const { avatar } = await request.validateUsing(uploadAvatarValidator)
    // avatar is a typed MultipartFile
  }
}
```

### Read the client IP

```ts title="app/controllers/audits_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'

export default class AuditsController {
  async record({ request, auth }: HttpContext) {
    const ip = request.ip()
    logger.info({ ip, userId: auth.user?.id }, 'Audit entry')
  }
}
```

Configure `trustProxy` when the app sits behind a proxy so `request.ip()` resolves to the real client IP.

### Read the request ID for logging

The request ID correlates log entries across services. AdonisJS uses `X-Request-Id` when present; otherwise it generates one.

```ts title="app/controllers/checkout_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'

export default class CheckoutController {
  async store({ request }: HttpContext) {
    const requestId = request.id()

    logger.info({ requestId }, 'Starting checkout')
    // ...
    logger.info({ requestId }, 'Checkout completed')
  }
}
```

### Read a server-set cookie

```ts title="app/middleware/refresh_session_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class RefreshSessionMiddleware {
  async handle({ request }: HttpContext, next: NextFn) {
    const session = request.encryptedCookie('refresh_session')
    if (session) {
      // refresh tokens, validate session window
    }

    await next()
  }
}
```

### Configure trusted proxies in `config/app.ts`

```ts title="config/app.ts"
import { defineConfig } from '@adonisjs/core/http'
import proxyAddr from 'proxy-addr'

export const http = defineConfig({
  trustProxy: proxyAddr.compile(['loopback', 'uniquelocal']),
})
```

Trusts loopback and private IP ranges. Replace with explicit IPs or CIDR ranges when the proxy IPs are known.

### Configure custom IP extraction for Cloudflare

```ts title="config/app.ts"
import { defineConfig } from '@adonisjs/core/http'
import type { IncomingMessage } from 'node:http'

export const http = defineConfig({
  getIp(request: IncomingMessage) {
    const cloudflareIp = request.headers['cf-connecting-ip']
    if (typeof cloudflareIp === 'string') {
      return cloudflareIp
    }
    return undefined
  },
})
```
