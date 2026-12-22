# Routing

## Contents

Read when defining, organizing, or extending routes in `start/routes.ts`.

- Defining handlers and controller-backed routes
- Validating and shaping route params
- Grouping, naming, and scoping routes
- Building resourceful route sets
- Rendering or redirecting directly from routes
- Extending the routing layer

## Recommended Defaults

- Define routes in `start/routes.ts`. Import the router via `import router from '@adonisjs/core/services/router'`.
- Use HTTP-verb methods (`router.get`, `router.post`, `router.put`, `router.patch`, `router.delete`).
- Use `router.any(path, handler)` when the route must match every method.
- Use `router.route(path, methods, handler)` when matching a custom method set.
- Wire controller-backed routes via `[controllers.<Name>, 'action']` from `#generated/controllers`.
- Reference routes by their auto-generated name. Pattern: `<snake_case_controller>.<method>` — `PostsController.index` → `posts.index`, `CategoryArchivesController.store` → `category_archives.store`, `TwoFactorAuthController.update` → `two_factor_auth.update`. Multi-word controllers always snake_case, never camelCase.
- Skip `.as(...)` when the auto-generated name is acceptable. Reach for `.as(...)` only when (a) renaming a controller route to something other than the auto name, or (b) naming a non-controller route (inline handler, brisk route) that other code resolves URLs against.
- Discover route names with `node ace list:routes`. Never infer a route name by reading the controller file and snake_casing in your head — run the command and read the registered name. Never invent a name you have not seen in the command output.
- Define route params with `:name`. Optional `:name?` and wildcard `*` must be the last segment.
- Read params from `ctx.params`. Access wildcard segments as `ctx.params['*']`.
- Validate and cast route params with `.where('param', matcher)`.
- Use built-in matchers first: `router.matchers.number()`, `router.matchers.uuid()`, `router.matchers.slug()`.
- Define a global matcher via `router.where('param', matcher)` for app-wide rules.
- Routes match in registration order. Register static routes before overlapping dynamic ones (e.g., `/posts/archived` before `/posts/:id`).
- For standard CRUD, use `router.resource('<name>', controllers.<Name>)` — generates seven RESTful actions auto-named `<name>.<action>`.
- Use `router.resource('parent.child', controllers.Child)` for nested resources. Member actions receive `params.<parent>_id` and `params.id`.
- Use `router.shallowResource('parent.child', controllers.Child)` when the child id is globally unique and member routes should drop the parent id.
- Filter a resource surface with `.apiOnly()` (drops `create` + `edit`), `.only([...])`, or `.except([...])`.
- Apply middleware to selected resource actions via `.use(['action', ...], middleware)`. Use `.use('*', middleware)` to gate every action.
- Define every resource exactly once. When some actions are public and others gated, apply per-action middleware on the same `router.resource(...)` — never split into two `router.resource(...)` calls.
- Use route groups (`router.group(() => { ... })`) when several routes share `.prefix(...)`, `.use(middleware)`, `.as(namespace)`, or `.domain(host)`.
- Render a page from the route layer with `router.on(path).renderInertia(page, props?)` or `router.on(path).render(view, data?)`.
- Redirect from the route layer with `router.on(path).redirectToRoute(name, params?, { qs? })` or `.redirectToPath(uri)`.
- Scope routes to a host with `.domain(...)` on a group. Read dynamic-subdomain segments from `ctx.subdomains`.
- Extend the routing layer via `Route.macro(...)` / `Route.getter(...)` (or the `Router`, `RouteGroup`, `RouteResource`, `BriskRoute` equivalents) imported from `@adonisjs/core/http`.
- Register routing extensions in a preload file (`start/*.ts`) or a provider (`providers/*_provider.ts`).

## Valid Alternatives

- Use inline route handlers when route logic is small and does not justify a controller.
- Use a custom `.where('param', { match, cast })` matcher when no built-in matcher fits.
- Apply route-level middleware via `.use(...)` on a single route when only one route needs it.

## Avoid By Default

- Do not use lazy controller imports (`() => import('#controllers/...')`) — `#generated/controllers`.
- Do not write inline route callbacks for non-trivial logic — extract to a controller.
- Do not write custom regex/cast matcher objects when a built-in matcher fits — `router.matchers.number()` / `.uuid()` / `.slug()`.
- Do not duplicate prefix, middleware, or naming across several routes — group them.
- Do not call `.as(...)` on a controller route to restate the auto name — drop the call.
- Do not expand a standard CRUD shape into seven manual routes — `router.resource(...)`.
- Do not split a shallow-nested-resource task into manual resource declarations — `router.shallowResource(...)`.
- Do not register static and dynamic sibling routes in arbitrary order — static first.

## Invalid Patterns

- Do not use `.validate({ params: ... })` for route-param validation — `.where('param', matcher)`.
- Do not call `router.apiOnly(() => { ... })` — `.apiOnly()` is a method on the resource registration.
- Do not call `router.resource(...).middleware({ ... })` — `.use(['action', ...], middleware)`.
- Do not extend the routing layer via prototype mutation or ad hoc helper mutation — `Route.macro` / `Route.getter`.
- Do not import router-extension targets from internal `src/...` paths — `@adonisjs/core/http`.
- Do not define router extensions inline in `start/routes.ts` — preload file or provider.
- Do not split one resource into two `router.resource(...)` calls with `.only([...])` to separate public and gated actions. A parameterized member route registered first shadows a sibling collection route registered later. Define the resource once and apply middleware per-action via `.use(['action', ...], middleware)`.
- Do not write `.as('categoryArchives.store')` or any camelCase route name — auto names are snake_case.

## Recipes

### Register a basic controller route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/posts/:id', [controllers.Posts, 'show'])
```

### Register a non-controller route and give it a name

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.get('/health', () => ({ status: 'ok' })).as('health')
```

### Add route param validation with a built-in matcher

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router
  .get('/orders/:id', [controllers.Orders, 'show'])
  .where('id', router.matchers.number())
```

### Add route param validation with a custom matcher

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router
  .get('/posts/:slug', [controllers.Posts, 'show'])
  .where('slug', {
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    cast: (value) => value.toLowerCase(),
  })
```

### Define a global matcher

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.where('id', router.matchers.uuid())
```

### Use an optional route param

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.get('/posts/:id?', ({ params }) => {
  if (!params.id) {
    return 'Showing all posts'
  }
  return `Showing post ${params.id}`
})
```

### Order static routes before overlapping dynamic ones

A static path must be declared before a sibling dynamic path that would otherwise match it. With `/posts/:id` first, every request to `/posts/archived` resolves to `PostsController.show` with `params.id === 'archived'`.

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/posts/archived', [controllers.PostArchives, 'index'])
router.get('/posts/:id', [controllers.Posts, 'show'])
```

### Use a wildcard route param

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.get('/docs/:category/*', ({ params }) => {
  return {
    category: params.category,
    parts: params['*'],
  }
})
```

### Group routes with shared prefix, middleware, and naming

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

router
  .group(() => {
    router.get('/users', [controllers.Users, 'index'])
    router.post('/users', [controllers.Users, 'store'])
  })
  .prefix('/api')
  .use(middleware.auth())
  .as('api')
```

### Register a standard resource route

Generates the seven RESTful actions:

- `GET /posts` → `index`
- `GET /posts/create` → `create`
- `POST /posts` → `store`
- `GET /posts/:id` → `show`
- `GET /posts/:id/edit` → `edit`
- `PUT|PATCH /posts/:id` → `update`
- `DELETE /posts/:id` → `destroy`

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.resource('posts', controllers.Posts)
```

### Register an API-only resource route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.resource('posts', controllers.Posts).apiOnly()
```

### Filter a resource route surface

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.resource('posts', controllers.Posts).only(['index', 'show'])
router.resource('posts', controllers.Posts).except(['create', 'edit'])
```

### Rename generated resource params

Use only when the task requires route params other than the default `:id`.

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.resource('posts', controllers.Posts).params({ posts: 'post' })
```

### Add middleware to selected resource actions

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'

router
  .resource('posts', controllers.Posts)
  .use(['store', 'update', 'destroy'], middleware.auth())
```

To gate every action, use `'*'`:

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'

router.resource('posts', controllers.Posts).use('*', middleware.auth())
```

### Register nested resource routes

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.resource('posts.comments', controllers.Comments)
```

Generates:

- `GET /posts/:post_id/comments`
- `GET /posts/:post_id/comments/create`
- `POST /posts/:post_id/comments`
- `GET /posts/:post_id/comments/:id`
- `GET /posts/:post_id/comments/:id/edit`
- `PUT|PATCH /posts/:post_id/comments/:id`
- `DELETE /posts/:post_id/comments/:id`

### Register shallow nested resource routes

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.shallowResource('posts.comments', controllers.Comments)
```

Collection routes keep the parent id; member routes drop it:

- `GET /posts/:post_id/comments`
- `GET /posts/:post_id/comments/create`
- `POST /posts/:post_id/comments`
- `GET /comments/:id`
- `GET /comments/:id/edit`
- `PUT|PATCH /comments/:id`
- `DELETE /comments/:id`

### Render an Inertia page directly from a route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.on('/').renderInertia('home', {}).as('home')
```

### Render an Edge view directly from a route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.on('/about').render('pages/about', { title: 'About us' })
```

### Redirect from a route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.on('/posts').redirectToRoute('articles.index')
```

### Redirect while forwarding or overriding params

Forwards params from the incoming route, or overrides them with a fixed value.

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.on('/posts/:id').redirectToRoute('articles.show')
router.on('/featured').redirectToRoute('articles.show', { id: 1 })
```

### Redirect with query-string values

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.on('/posts').redirectToRoute('articles.index', {}, {
  qs: { limit: 20, page: 1 },
})
```

### Scope routes to a domain

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router
  .group(() => {
    router.get('/articles', () => {})
  })
  .domain('blog.adonisjs.com')
```

### Scope routes to a dynamic subdomain

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router
  .group(() => {
    router.get('/dashboard', ({ subdomains }) => {
      return `Dashboard for ${subdomains.tenant}`
    })
  })
  .domain(':tenant.adonisjs.com')
```

### Extend a route with a macro in a preload or provider

```ts title="start/routes_macros.ts"
import { Route } from '@adonisjs/core/http'

declare module '@adonisjs/core/http' {
  interface Route {
    tracking(eventName: string): this
  }
}

Route.macro('tracking', function (this: Route, eventName: string) {
  return this.use((_, next) => {
    console.log(`Tracking event: ${eventName}`)
    return next()
  })
})
```

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.get('/posts/:id', () => {}).tracking('posts.show')
```
