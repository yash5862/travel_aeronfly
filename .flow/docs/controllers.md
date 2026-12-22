# Controllers: Inertia React

## Contents

Read when scaffolding a controller, wiring routes, or shaping Inertia React responses.

- Creating and wiring controller files
- Structuring resourceful CRUD controllers
- Applying constructor or method injection
- Rendering pages and redirecting after writes
- Keeping controller output aligned with typed page props

## Recommended Defaults

- Scaffold via `node ace make:controller <name>`. One controller class per file at `app/controllers/<name>_controller.ts`, default-exported `<Name>Controller`.
- Type actions as class methods with `HttpContext` first. Destructure only what the action needs (`{ inertia, request, response, session, params }`).
- Wire routes via `[controllers.<Name>, 'action']` from `#generated/controllers`. The barrel at `.adonisjs/server/controllers.ts` is auto-maintained.
- Treat controllers as request-scoped. Per-request instance properties are fine.
- Use class-level `@inject()` when the same dependency is needed across multiple actions.
- Use method-level `@inject()` when only one action needs the dependency. `HttpContext` first; injected deps after.
- Keep request orchestration in the controller. Move reusable business logic to services. Move shared types to project-root `types/`.
- Export only the controller class from the file.
- Use `inertia.render('page/path', { props })` for page-rendering actions.
- Read `.adonisjs/server/pages.d.ts` to confirm the page name and prop interface before authoring the props object.
- Wrap rich types (models, classes) with a transformer at the top level only.
- Pass plain objects directly when no transformer-backed serialization is needed.
- Form submissions end with `session.flash('success' | 'error', message)` followed by `response.redirect().toRoute(name, params)` (or `.back()`).
- For standard CRUD, scaffold via `make:controller <name> --resource` and register with `router.resource('<name>', controllers.<Name>)`.
- Inertia React resource sets keep all seven actions including `create` and `edit` (both render pages).
- Define every resource exactly once. When some actions are public and others gated, apply per-action middleware on the same `router.resource(...)` — never split into two `router.resource(...)` calls.
- Nest with `router.resource('posts.comments', controllers.Comments)`.
- Use `router.shallowResource(...)` when the child is uniquely identified without the parent ID on member routes.
- Reference routes by their auto-generated name (`posts.index`, `posts.show`, ...). Reach for `.as(...)` or `.params(...)` only when the task requires renaming.
- Filter resource sets via `.only([...])` or `.except([...])`.
- Apply middleware via `.use(['action', ...], middleware)` for a subset, `.use('*', middleware)` to gate every action.
- Customize `directories.controllers` and `barrelFiles.controllers` in `adonisrc.ts` only when the project layout genuinely diverges.

## Valid Alternatives

- Return a value directly from an action for non-page shapes that don't pass through `inertia.render(...)` or `response.redirect(...)`.
- Use instance properties for per-request scoped state.
- Use a non-resource controller with explicit actions when the task is not CRUD-shaped.
- Use `serialize(...)` only when the task is explicitly a JSON API route rather than an Inertia page flow.

## Avoid By Default

- Do not read form / JSON body fields via `request.all()`, `request.only(...)`, `request.body()`, or ad hoc `request.input(...)` reads — `request.validateUsing(<validator>)`.
- Do not load a foreign-key row in the controller and throw on missing — validate the identifier with `.exists(...)` (or callback form for ownership-aware lookups) on the validator.
- Do not keep route handlers inline once the route surface becomes substantial — extract into a controller.
- Do not generate a resourceful controller when the task needs only one or two unrelated actions — non-resource controller.
- Do not use constructor injection when only one method needs the dependency — method-level `@inject()`.
- Do not write inline helper methods on controllers for non-HTTP logic — extract to a service.
- Do not declare reusable type definitions inline — relocate to project-root `types/`.
- Do not nest resources deeply when the relationship isn't part of the route design — flat or shallow.

## Invalid Patterns

- Do not place method-injected dependencies before `HttpContext` — `HttpContext` first.
- Do not treat controllers as singleton handlers — instances are per-request.
- Do not edit the generated barrel `.adonisjs/server/controllers.ts` — it is auto-generated.
- Do not diverge from the `<name>_controller.ts` + `<Name>Controller` convention — use the Ace generator.
- Do not export helper functions, constants, or types from a controller file — relocate.
- Do not use `response.json(...)` or `serialize(...)` for ordinary Inertia page responses — `inertia.render(...)`.
- Do not pass model instances or other rich objects directly as Inertia page props — wrap with a transformer at the top level.
- Do not apply transformers to nested values inside a larger prop object — transform the top-level prop value.
- Do not branch `inertia.render(...)` between different pages per auth state or role inside one controller action. Diverge at the route layer — separate routes map to separate controllers, or a middleware redirect routes the user.
- Do not define page prop shapes by guessing — read `.adonisjs/server/pages.d.ts` and match the declared interface.
- Do not replace `router.resource(...)` with seven manual routes — `router.resource(...)`.
- Do not include parent IDs on shallow member routes after `router.shallowResource(...)` — child id alone.
- Do not split one resource into two `router.resource(...)` calls with `.only([...])` to separate public and gated actions. A parameterized member route registered first shadows a sibling collection route registered later. Define the resource once and apply per-action middleware via `.use(['action', ...], middleware)`.

## Recipes

### Create a standard controller

```bash
node ace make:controller posts
```

### Wire a controller into routes

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/posts', [controllers.Posts, 'index'])
```

### Render an Inertia React page

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async index({ inertia }: HttpContext) {
    return inertia.render('posts/index', {
      title: 'Posts',
      filters: {
        search: '',
      },
    })
  }
}
```

### Use a transformer for a top-level page prop

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'

export default class PostsController {
  async show({ params, inertia }: HttpContext) {
    const post = await Post.findOrFail(params.id)

    return inertia.render('posts/show', {
      post: PostTransformer.transform(post),
    })
  }
}
```

### Use plain object props when no transformer is needed

```ts title="app/controllers/dashboard_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class DashboardController {
  async index({ inertia }: HttpContext) {
    return inertia.render('dashboard/index', {
      title: 'Dashboard',
      stats: {
        posts: 12,
        drafts: 3,
      },
    })
  }
}
```

### Redirect after a form submission

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import { createPostValidator } from '#validators/post'

export default class PostsController {
  async store({ request, response, session }: HttpContext) {
    const payload = await request.validateUsing(createPostValidator)
    const post = await Post.create(payload)

    session.flash('success', `Post "${post.title}" created`)
    return response.redirect().toRoute('posts.show', { id: post.id })
  }
}
```

### Use constructor injection

```ts title="app/controllers/users_controller.ts"
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import UserService from '#services/user_service'
import UserTransformer from '#transformers/user_transformer'

@inject()
export default class UsersController {
  constructor(protected userService: UserService) {}

  async index({ inertia }: HttpContext) {
    const users = await this.userService.all()

    return inertia.render('users/index', {
      users: UserTransformer.transform(users),
    })
  }
}
```

### Use method injection

```ts title="app/controllers/users_controller.ts"
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import UserService from '#services/user_service'
import UserNotificationService from '#services/user_notification_service'

export default class UsersController {
  @inject()
  async notifyUser(
    { params, response, session }: HttpContext,
    userService: UserService,
    userNotificationService: UserNotificationService
  ) {
    const user = await userService.find(params.id)
    await userNotificationService.sendWelcome(user)

    session.flash('success', 'Welcome email sent')
    return response.redirect().toRoute('users.show', { id: params.id })
  }
}
```

### Generate a resourceful controller

```bash
node ace make:controller posts --resource
```

### Register a resource route set

Keeps all seven actions; `create` and `edit` render pages.

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.resource('posts', controllers.Posts)
```

### Apply middleware to a subset of resource actions

Define the resource once. Gate the write actions while leaving read actions open.

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'

router
  .resource('posts', controllers.Posts)
  .use(['create', 'store', 'edit', 'update', 'destroy'], middleware.auth())
```
