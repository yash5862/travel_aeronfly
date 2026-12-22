# Authentication

## Contents

Read when installing or wiring AdonisJS authentication, choosing a guard, protecting routes, or switching between guards in code.

- Choosing between session, access tokens, and basic auth
- Configuring authentication for one or more app entry points
- Protecting routes that require a signed-in user
- Allowing a route to authenticate through more than one guard
- Reading the authenticated user inside app code
- Logging users in or out through the correct authentication flow
- Issuing or invalidating tokens for token-based clients

## Recommended Defaults

- Define the guards your app uses in `config/auth.ts`.
- Prefer one guard per transport or client contract. Do not create separate guards for app roles; model roles and permissions inside the app.
- Set `default` to the guard most routes use. Override per route with `middleware.auth({ guards: [...] })` when a route should authenticate differently.
- Use `middleware.auth()` to protect routes. Pass `guards: [...]` only when the route must accept or require specific guards.
- Use `auth.use('guard')` only for guard-specific methods such as `login`, `logout`, `createToken`, or `invalidateToken`.
- When code needs an authenticated user, make sure the route is protected with `middleware.auth(...)` and then read the user with `auth.getUserOrFail()`.
- Use `auth.authenticatedViaGuard` when downstream logic depends on which guard succeeded.
- Keep credential verification on the User model with `User.verifyCredentials(...)` before session login or token issuance. It is the timing-safe path.

## Valid Alternatives

- Pass multiple guards to `middleware.auth({ guards: [...] })` when a route may authenticate through more than one entry point.

## Avoid By Default

- Do not protect routes by manually reading cookies or the `Authorization` header. Use `middleware.auth(...)`.
- Do not call guard-specific APIs through the wrong guard name. `login` and `logout` belong to session guards; `createToken` and `invalidateToken` belong to access-token guards.
- Do not make routes depend on the global default guard when the route contract is narrower. Pass the intended guard list explicitly.
- Do not verify passwords inline with `hash.verify(...)` in controllers. Use `User.verifyCredentials(...)`.
- Do not create extra guards to model roles like admin vs member. Use authorization or permissions after authentication.
- Do not rely on `auth.user!`. Protect the route with `middleware.auth(...)` and use `auth.getUserOrFail()`.

## Invalid Patterns

- Do not replace `@adonisjs/auth/initialize_auth_middleware` with `#middleware/auth_middleware`. The initialize middleware sets up `ctx.auth`; the named auth middleware performs authentication.
- Do not mutate `config/auth.ts` defaults at runtime to switch guards for one request. Use `middleware.auth({ guards: [...] })`.
- Do not issue session logins for API token flows or bearer tokens for browser-session flows by accident. Pick the guard that matches the client contract.

## Recipes

### Configure multiple guards in one app

```ts title="config/auth.ts"
import { defineConfig } from '@adonisjs/auth'
import { sessionGuard, sessionUserProvider } from '@adonisjs/auth/session'
import { tokensGuard, tokensUserProvider } from '@adonisjs/auth/access_tokens'
import { basicAuthGuard, basicAuthUserProvider } from '@adonisjs/auth/basic_auth'

const authConfig = defineConfig({
  default: 'web',
  guards: {
    web: sessionGuard({
      provider: sessionUserProvider({
        model: () => import('#models/user'),
      }),
    }),
    api: tokensGuard({
      provider: tokensUserProvider({
        tokens: 'accessTokens',
        model: () => import('#models/user'),
      }),
    }),
    basic: basicAuthGuard({
      provider: basicAuthUserProvider({
        model: () => import('#models/user'),
      }),
    }),
  },
})

export default authConfig
```

### Protect a route with the default guard

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

router
  .get('/dashboard', ({ auth }) => {
    const user = auth.getUserOrFail()
    return { id: user.id, email: user.email }
  })
  .use(middleware.auth())
```

### Protect a route with explicit guards

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

router
  .get('/account', ({ auth }) => {
    const user = auth.getUserOrFail()

    return {
      authenticatedVia: auth.authenticatedViaGuard,
      id: user.id,
    }
  })
  .use(middleware.auth({ guards: ['web', 'api'] }))
```

### Log a user in with the session guard

```ts title="app/controllers/session_controller.ts"
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionController {
  async store({ request, auth, response }: HttpContext) {
    const { email, password } = request.only(['email', 'password'])
    const user = await User.verifyCredentials(email, password)

    await auth.use('web').login(user)

    return response.redirect().toPath('/dashboard')
  }
}
```

### Log a user out with the session guard

```ts title="app/controllers/session_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionController {
  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()

    return response.redirect().toPath('/login')
  }
}
```

### Issue an access token

```ts title="app/controllers/api_tokens_controller.ts"
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class ApiTokensController {
  async store({ request, auth }: HttpContext) {
    const { email, password } = request.only(['email', 'password'])
    const user = await User.verifyCredentials(email, password)

    return await auth.use('api').createToken(user)
  }
}
```

### Invalidate the current access token

```ts title="app/controllers/api_tokens_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class ApiTokensController {
  async destroy({ auth }: HttpContext) {
    await auth.use('api').invalidateToken()
  }
}
```
