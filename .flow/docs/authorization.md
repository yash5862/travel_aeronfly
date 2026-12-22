# Authorization: Inertia React

## Contents

Read when defining permission keys, choosing the authorization subject, gating Inertia React routes or UI, or using a policy for runtime checks.

- Defining permission keys and exporting types
- Choosing the authorization subject and storage shape
- Setting up models, pivots, and migrations
- Gating routes with authorization middleware
- Using policies for runtime checks
- Sharing or rendering permission outcomes in the UI
- Defaults, alternatives, and patterns to avoid

## Recommended Defaults

- Identify the subject first — the model whose `getPermissions()` resolves at request time:
  - **Global** — subject is User. Permissions follow the user across every request.
  - **Scope-membership** — subject is the membership entity (`TeamMember`, `ProjectMembership`, `OrgMember`). Same user can hold different permissions per scope.
  - **Direct (no roles)** — subject is User or membership; permissions assigned without an intermediate Role.
- Apply `withRoles({ roleModel: () => Role, pivotTable: '<subject>_roles', pivotForeignKey?: '<subject>_id' })` on the subject. Set `pivotForeignKey` when the pivot FK diverges from `user_id` (e.g., `team_member_id` on a TeamMember subject).
- Apply `withPermissions()` on the model that **stores** permissions: Role in role-based apps, subject in direct-permission apps.
- In role-based apps where the subject also needs ad-hoc permissions outside any role, stack `withPermissions()` on the subject. `getPermissions` deduplicates across role-derived and direct.
- Define permissions in `start/permissions.ts` via `definePermissions(...)`. Use `prefix(...)` to namespace as `prefix:resource.action`.
- Export both `permissions` and `PermissionKey` from `start/permissions.ts`. Type: `export type PermissionKey = ReturnType<typeof permissions.keys>[number]`.
- Reference keys via `permissions.getKey('resource.action')` at write sites (`givePermission(s)`, `syncPermissions`, `scopeTo`). Typos throw at compile time.
- Register `permissions.abilities()` at module top of `initialize_bouncer_middleware.ts` so it computes once per process.
- Update `declare module '@adonisjs/core/http'` `typeof allAbilities` after spreading generated abilities into the Bouncer constructor.
- Call `permissions.createAccessFor(subject)` for boolean checks. Returned `Access` is cached per entity per request.
- Use `access.allows(key)` / `access.denies(key)`. Narrow with `access.scopeTo(abilities)` before checking when scoping to a token's abilities.
- For pure permission-key gates (no runtime data), apply `middleware.authorize('key')` on the route. No `bouncer.*` call in the controller.
- Use `middleware.authorize([...])` (array, OR semantics) when any one of several keys grants access.
- For gates depending on runtime data (ownership, conditional state, relationship lookups), encapsulate in a Bouncer policy method.
- Inside the policy method, gate the permission key first (`access.denies(key)`), then check the runtime condition. Return `true` only when both pass.
- Global apps: invoke via `bouncer.with(Policy).authorize('action', resource)`. `ctx.bouncer` binds to `ctx.auth.user`.
- Scope-membership apps: policy's first parameter is the membership entity. Construct `new Bouncer(member, permissionAbilities, policies)` per request (with `permissionAbilities = permissions.abilities()` cached at module top). `ctx.bouncer` would resolve the wrong access set.
- Authorize before validating. Call `bouncer.with(Policy).authorize(...)` before `request.validateUsing(...)`.
- Global handler converts `errors.E_AUTHORIZATION_FAILURE` to flash + redirect-back. No `try`/`catch`.
- Scope-membership apps: modify `app/middleware/authorize_middleware.ts` to load the active membership and call `permissions.createAccessFor(membership)`.
- Token scoping: modify the middleware to read `ctx.auth.user.currentAccessToken?.abilities` and call `access.scopeTo(abilities)` before the check.
- Inside abilities and policies, set custom message and status via `AuthorizationResponse.deny(message, status)`. The thrown exception carries them.
- Share the user's full permission set with the frontend as `userPermissions: PermissionKey[]` from `InertiaMiddleware.share()`, wrapped in `ctx.inertia.once(...)`. Empty array for guests. Partial reloads that do not request `userPermissions` skip the resolution.
- Read shared permissions via `<Guard>` from `~/utils/permissions`. Forms: `<Guard for="key">` (single), `<Guard for={[...]}>` (OR), `<Guard for={[...]} match="all">` (AND).
- Import `Link` / `Form` from `@adonisjs/inertia/react` so route names and type-safe params resolve.
- For per-row policy-backed outcomes (ownership-aware update/delete), compute inside the transformer's `toObject` via `bouncer.with(Policy).allows('action', this.resource)`. Use `allows` (not `authorize`) — thrown exception would abort the response.
- Per-row transformer outcomes are for policy-backed gates only. Pure permission-key gates (`post.create`) do not vary by row — read on the page through `<Guard>`.
- Write paths end with `session.flash('success' | 'error', message)` then `response.redirect()` to a route. Read responses use `inertia.render('page/path', { props })`.

## Valid Alternatives

- Use `bouncer.allows('resource.action')` / `denies(...)` when the controller branch consumes the boolean.
- Use `bouncer.execute('resource.action')` when the branch must inspect `result.status` or `result.message`.
- Use `bouncer.authorize('resource.action', tokenAbilities)` for one-off token-scoped checks; otherwise customize the middleware.
- Use a separate scope-aware middleware (`middleware.authorizeTeam('post.create')`) when the app has multiple parallel scope hierarchies.
- Stack `withPermissions()` on the subject in role-based apps when ad-hoc extras must live outside any role.
- Use `hasAccess(userPermissions, key)` from `@adonisplus/permissions` in non-component contexts (custom hooks, utility code) where a JSX gate doesn't fit.

## Avoid By Default

- Do not put `withRoles` on User in a scope-membership app — membership entity instead.
- Do not call `bouncer.authorize('key')` in the controller when a route middleware can gate the same key — `middleware.authorize('key')`.
- Do not pair `middleware.authorize('key')` with `bouncer.with(Policy).authorize('action', resource)` — policy alone (gates the key internally).
- Do not invoke an escape-hatch policy via `ctx.bouncer.with(Policy).authorize(...)` in a scope-membership app — construct `new Bouncer(member, ...)` per request.
- Do not introduce a Role model when permissions are direct-only — `withPermissions()` on the subject.
- Do not split one subject's authorization across User and a membership in the same app — pick one.
- Do not hand-write a Bouncer ability whose body is "user has permission X" — permission key + middleware.
- Do not call `permissions.abilities()` inside a middleware `handle` — register at module top.
- Do not hardcode permission key strings outside `permissions.getKey(...)` at write sites.
- Do not inline ownership checks in controllers — policy.
- Do not compose `access.allows(key) && bouncer.with(Policy).allows(...)` in transformers — `bouncer.with(Policy).allows(...)` alone.
- Do not attach pure permission-key booleans to transformer rows (`permissions.create` per row) — `<Guard>` on the page.
- Do not share a structured `permissions: { post: { create: boolean } }` object from `share()` — share the flat `userPermissions: PermissionKey[]` array.
- Do not read `userPermissions` directly with `usePage` — use `<Guard>` for uniform page authoring.
- Do not call permission-resolving code inside `share()` without `ctx.inertia.once(...)` — reruns on every partial reload.

## Invalid Patterns

- Do not encode ownership in permission keys (`post.editOwn`) — Bouncer policy.
- Do not call `AuthorizationResponse.deny(...)` from a controller — only abilities and policies shape custom message/status.
- Do not throw `new Exception('Forbidden', { status: 403 })` — `middleware.authorize` or `bouncer.authorize`.
- Do not call `response.abort('Forbidden', 403)` — method does not exist; middleware or typed exception.
- Do not wrap `bouncer.authorize` in `try`/`catch` that converts back to a manual response — global handler.
- Do not pre-construct shared exception instances and throw across requests — instantiate at the throw site.
- Do not call abilities directly (`await editPost(user, post)`) — through `ctx.bouncer` (or `new Bouncer(...)` in scope-membership apps).
- Do not use `response.forbidden` / `unauthorized` / `notFound` / `badRequest` — JSON bodies bypass the flash + redirect path.
- Do not import `Link` / `Form` from `@inertiajs/react` — `@adonisjs/inertia/react`.

## Recipes

### Define permissions and export `PermissionKey`

`aliases` rename a key without breaking stored assignments. `inactive: true` retires a key without removing the definition.

```ts title="start/permissions.ts"
import { definePermissions, prefix } from '@adonisplus/permissions'

export const permissions = definePermissions(
  prefix('admin', {
    post: { create: true, update: true, delete: true },
  }),
  {
    post: {
      create: 'Create new posts',
      update: 'Update existing posts',
      delete: {
        description: 'Delete posts permanently',
        aliases: ['post.remove'],
      },
      archive: {
        description: 'Archive posts',
        inactive: true,
      },
    },
    announcement: {
      view: 'View announcements',
      create: 'Create announcements',
      update: 'Edit announcements',
      delete: 'Delete announcements',
    },
  }
)

export type PermissionKey = ReturnType<typeof permissions.keys>[number]
```

### Roles table migration

`permissions` holds a JSON array of keys; `withPermissions()` parses it.

```ts title="database/migrations/xxxx_create_roles.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'roles'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name').unique().notNullable()
      table.text('permissions').defaultTo('[]')
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Pivot migration — global apps

```ts title="database/migrations/xxxx_create_user_roles.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_roles'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('user_id').notNullable().unsigned()
      table.integer('role_id').notNullable().unsigned()
      table.unique(['user_id', 'role_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Pivot migration — scope-membership apps

Assumes the membership table (e.g., `team_members`) exists with a `(team_id, user_id)` unique constraint.

```ts title="database/migrations/xxxx_create_team_member_roles.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'team_member_roles'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('team_member_id').notNullable().unsigned()
      table.integer('role_id').notNullable().unsigned()
      table.unique(['team_member_id', 'role_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

### Direct permissions migration — direct-permission apps

```ts title="database/migrations/xxxx_add_permissions_to_users.ts"
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.text('permissions').defaultTo('[]')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('permissions')
    })
  }
}
```

### Apply `withPermissions` to the Role model

```ts title="app/models/role.ts"
import { RoleSchema } from '#database/schema'
import { compose } from '@adonisjs/core/helpers'
import { withPermissions } from '@adonisplus/permissions'

export default class Role extends compose(RoleSchema, withPermissions()) {}
```

### Apply `withRoles` to the authorization subject

User in global apps, membership entity in scope-membership apps. Set `pivotForeignKey` when the pivot FK diverges from `user_id`.

Global app:

```ts title="app/models/user.ts"
import { UserSchema } from '#database/schema'
import { compose } from '@adonisjs/core/helpers'
import { withRoles } from '@adonisplus/permissions'
import Role from '#models/role'

export default class User extends compose(
  UserSchema,
  withRoles({
    roleModel: () => Role,
    pivotTable: 'user_roles',
  })
) {}
```

Scope-membership app:

```ts title="app/models/team_member.ts"
import { TeamMemberSchema } from '#database/schema'
import { compose } from '@adonisjs/core/helpers'
import { withRoles } from '@adonisplus/permissions'
import Role from '#models/role'

export default class TeamMember extends compose(
  TeamMemberSchema,
  withRoles({
    roleModel: () => Role,
    pivotTable: 'team_member_roles',
    pivotForeignKey: 'team_member_id',
  })
) {}
```

In scope-membership apps, User does not apply `withRoles` — assignments live on the membership entity.

### Apply `withPermissions` directly to the subject

Direct-permission apps (no Role). Also stacks on `withRoles()` for ad-hoc extras outside any role.

```ts title="app/models/user.ts"
import { UserSchema } from '#database/schema'
import { compose } from '@adonisjs/core/helpers'
import { withPermissions } from '@adonisplus/permissions'

export default class User extends compose(UserSchema, withPermissions()) {}
```

### Register generated abilities in the Bouncer middleware

```ts title="app/middleware/initialize_bouncer_middleware.ts"
import { Bouncer } from '@adonisjs/bouncer'
import * as abilities from '#abilities/main'
import { policies } from '#generated/policies'
import { permissions } from '#start/permissions'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

const allAbilities = {
  ...abilities,
  ...permissions.abilities(),
}

export default class InitializeBouncerMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    ctx.bouncer = new Bouncer(
      () => ctx.auth.user || null,
      allAbilities,
      policies
    ).setContainerResolver(ctx.containerResolver)

    return next()
  }
}

declare module '@adonisjs/core/http' {
  export interface HttpContext {
    bouncer: Bouncer<
      Exclude<HttpContext['auth']['user'], undefined>,
      typeof allAbilities,
      typeof policies
    >
  }
}
```

### Apply `middleware.authorize('key')` on a route

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import PostsController from '#controllers/posts_controller'

router
  .post('posts', [PostsController, 'store'])
  .use(middleware.authorize('post.create'))
```

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import { createPostValidator } from '#validators/post'

export default class PostsController {
  async store({ request, response, session }: HttpContext) {
    const payload = await request.validateUsing(createPostValidator)
    const post = await Post.create(payload)

    session.flash('success', 'Post created')
    return response.redirect().toRoute('posts.show', { id: post.id })
  }
}
```

### Apply `middleware.authorize([...])` for OR-semantics

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import PostsController from '#controllers/posts_controller'

router
  .post('posts/:id/publish', [PostsController, 'publish'])
  .use(middleware.authorize(['post.publish', 'post.archive']))
```

### Customize the middleware for scope-membership apps

Default middleware uses `ctx.auth.user` — wrong here. Resolve the active membership and call `permissions.createAccessFor(membership)`.

If another middleware already loads the active membership onto `ctx` (`ctx.activeMember`, `ctx.teamMember`), read from there. Otherwise flag the missing dedicated middleware to the user; the inline query below is a fallback.

```ts title="app/middleware/authorize_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { AuthorizationResponse, errors } from '@adonisjs/bouncer'
import { permissions, type PermissionKey } from '#start/permissions'
import TeamMember from '#models/team_member'

export default class AuthorizeMiddleware {
  protected createAccessDeniedResponse() {
    return AuthorizationResponse.deny('Access denied', 403)
  }

  async handle(ctx: HttpContext, next: NextFn, ability: PermissionKey | PermissionKey[]) {
    const user = ctx.auth.user
    if (!user) {
      throw new errors.E_AUTHORIZATION_FAILURE(this.createAccessDeniedResponse())
    }

    const teamId = ctx.params.teamId
    const member = await TeamMember.query()
      .where('teamId', teamId)
      .where('userId', user.id)
      .first()

    if (!member) {
      throw new errors.E_AUTHORIZATION_FAILURE(this.createAccessDeniedResponse())
    }

    const access = await permissions.createAccessFor(member)
    const allowed = Array.isArray(ability)
      ? ability.some((a) => access.allows(a))
      : access.allows(ability)

    if (!allowed) {
      throw new errors.E_AUTHORIZATION_FAILURE(this.createAccessDeniedResponse())
    }
    return next()
  }
}
```

### Customize the middleware for token scoping

Session-authenticated requests have no token and bypass scoping.

```ts title="app/middleware/authorize_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { AuthorizationResponse, errors } from '@adonisjs/bouncer'
import { permissions, type PermissionKey } from '#start/permissions'

export default class AuthorizeMiddleware {
  protected createAccessDeniedResponse() {
    return AuthorizationResponse.deny('Access denied', 403)
  }

  async handle(ctx: HttpContext, next: NextFn, ability: PermissionKey | PermissionKey[]) {
    const user = ctx.auth.user
    if (!user) {
      throw new errors.E_AUTHORIZATION_FAILURE(this.createAccessDeniedResponse())
    }

    const access = await permissions.createAccessFor(user)

    const tokenAbilities = user.currentAccessToken?.abilities
    if (tokenAbilities) {
      access.scopeTo(tokenAbilities)
    }

    const allowed = Array.isArray(ability)
      ? ability.some((a) => access.allows(a))
      : access.allows(ability)

    if (!allowed) {
      throw new errors.E_AUTHORIZATION_FAILURE(this.createAccessDeniedResponse())
    }
    return next()
  }
}
```

### Author a Bouncer policy for runtime gates — global apps

Route does NOT apply `middleware.authorize(...)` — policy gates the permission internally.

```ts title="app/policies/post_policy.ts"
import User from '#models/user'
import Post from '#models/post'
import { BasePolicy } from '@adonisjs/bouncer'
import { permissions } from '#start/permissions'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'

export default class PostPolicy extends BasePolicy {
  async update(user: User, post: Post): Promise<AuthorizerResponse> {
    const access = await permissions.createAccessFor(user)
    if (access.denies('post.update')) {
      return false
    }
    return user.id === post.userId
  }

  async delete(user: User, post: Post): Promise<AuthorizerResponse> {
    const access = await permissions.createAccessFor(user)
    if (access.denies('post.delete')) {
      return false
    }
    return user.id === post.userId
  }
}
```

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import PostPolicy from '#policies/post_policy'
import { updatePostValidator } from '#validators/post'

export default class PostsController {
  async update({ bouncer, params, request, response, session }: HttpContext) {
    const post = await Post.findOrFail(params.id)
    await bouncer.with(PostPolicy).authorize('update', post)

    const payload = await request.validateUsing(updatePostValidator)
    post.merge(payload)
    await post.save()

    session.flash('success', 'Post updated')
    return response.redirect().toRoute('posts.show', { id: post.id })
  }
}
```

### Author a Bouncer policy for runtime gates — scope-membership apps

Policy's first parameter is the membership entity. Controller constructs `new Bouncer(member, permissionAbilities, policies)` per request — `ctx.bouncer` would bind to `ctx.auth.user`. `permissionAbilities` is cached at module top.

```ts title="app/policies/post_policy.ts"
import TeamMember from '#models/team_member'
import Post from '#models/post'
import { BasePolicy } from '@adonisjs/bouncer'
import { permissions } from '#start/permissions'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'

export default class PostPolicy extends BasePolicy {
  async update(member: TeamMember, post: Post): Promise<AuthorizerResponse> {
    const access = await permissions.createAccessFor(member)
    if (access.denies('post.update')) {
      return false
    }
    return member.userId === post.authorId
  }

  async delete(member: TeamMember, post: Post): Promise<AuthorizerResponse> {
    const access = await permissions.createAccessFor(member)
    if (access.denies('post.delete')) {
      return false
    }
    return member.userId === post.authorId
  }
}
```

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { Bouncer } from '@adonisjs/bouncer'
import { permissions } from '#start/permissions'
import { policies } from '#generated/policies'
import TeamMember from '#models/team_member'
import Post from '#models/post'
import PostPolicy from '#policies/post_policy'
import { updatePostValidator } from '#validators/post'

const permissionAbilities = permissions.abilities()

export default class PostsController {
  async update({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const member = await TeamMember.query()
      .where('teamId', params.teamId)
      .where('userId', user.id)
      .firstOrFail()
    const post = await Post.findOrFail(params.id)

    const bouncer = new Bouncer(member, permissionAbilities, policies)
    await bouncer.with(PostPolicy).authorize('update', post)

    const payload = await request.validateUsing(updatePostValidator)
    post.merge(payload)
    await post.save()

    session.flash('success', 'Post updated')
    return response.redirect().toRoute('teams.posts.show', { teamId: params.teamId, id: post.id })
  }
}
```

### Per-row policy outcomes in a transformer

`allows` (not `authorize`) — denied row produces `false`, not an aborted response.

```ts title="app/transformers/post_transformer.ts"
import Post from '#models/post'
import { inject } from '@adonisjs/core'
import { HttpContext } from '@adonisjs/core/http'
import PostPolicy from '#policies/post_policy'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class PostTransformer extends BaseTransformer<Post> {
  @inject()
  async toObject({ bouncer }: HttpContext) {
    const policy = bouncer.with(PostPolicy)

    return {
      id: this.resource.id,
      title: this.resource.title,
      body: this.resource.body,
      permissions: {
        update: await policy.allows('update', this.resource),
        delete: await policy.allows('delete', this.resource),
      },
    }
  }
}
```

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { InertiaProps } from '~/types'
import { Data } from '@generated/data'

type PageProps = InertiaProps<{
  posts: Data.Post[]
}>

export default function PostsIndex({ posts }: PageProps) {
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.id}>
          <span>{post.title}</span>
          {post.permissions.update && (
            <Link route="posts.edit" routeParams={{ id: post.id }}>Edit</Link>
          )}
        </li>
      ))}
    </ul>
  )
}
```

### Share `userPermissions` via the Inertia middleware

`inertia.once(...)` runs only on full page loads. Guests receive an empty array.

```ts title="app/middleware/inertia_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware'
import { permissions, type PermissionKey } from '#start/permissions'

export default class InertiaMiddleware extends BaseInertiaMiddleware {
  async share(ctx: HttpContext) {
    return {
      auth: { user: ctx.auth.user },
      userPermissions: ctx.inertia.once(async () => {
        if (!ctx.auth.user) {
          return [] as PermissionKey[]
        }

        const access = await permissions.createAccessFor(ctx.auth.user)
        return access.permissions() as PermissionKey[]
      }),
    }
  }
}
```

### Use `<Guard>` on the page

`<Guard>` is generated by `node ace configure @adonisplus/permissions` at `inertia/utils/permissions.tsx`.

```tsx
import { Guard } from '~/utils/permissions'

// Single key
<Guard for="post.create">
  <Link route="posts.create">New Post</Link>
</Guard>

// Any-of (OR) — passes if the user holds any one of the listed keys
<Guard for={['post.update', 'post.archive']}>
  <Link route="posts.edit" routeParams={{ id: post.id }}>Manage Post</Link>
</Guard>

// All-of — passes only if the user holds every listed key
<Guard for={['post.create', 'post.publish']} match="all">
  <Link route="posts.create">Create + Publish</Link>
</Guard>
```

## Examples

### Routes + controller + page for a CRUD resource gated by middleware

`Announcement` — pure-permission case: every CRUD action gates on a single key; page uses `<Guard>` against the same keys.

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import AnnouncementsController from '#controllers/announcements_controller'

router
  .get('announcements', [AnnouncementsController, 'index'])
  .use(middleware.authorize('announcement.view'))

router
  .get('announcements/:id', [AnnouncementsController, 'show'])
  .use(middleware.authorize('announcement.view'))

router
  .post('announcements', [AnnouncementsController, 'store'])
  .use(middleware.authorize('announcement.create'))

router
  .put('announcements/:id', [AnnouncementsController, 'update'])
  .use(middleware.authorize('announcement.update'))

router
  .delete('announcements/:id', [AnnouncementsController, 'destroy'])
  .use(middleware.authorize('announcement.delete'))
```

```ts title="app/controllers/announcements_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Announcement from '#models/announcement'
import AnnouncementTransformer from '#transformers/announcement_transformer'
import {
  createAnnouncementValidator,
  updateAnnouncementValidator,
} from '#validators/announcement'

export default class AnnouncementsController {
  async index({ inertia }: HttpContext) {
    const announcements = await Announcement.query().orderBy('created_at', 'desc')

    return inertia.render('announcements/index', {
      announcements: AnnouncementTransformer.transform(announcements),
    })
  }

  async show({ inertia, params }: HttpContext) {
    const announcement = await Announcement.findOrFail(params.id)

    return inertia.render('announcements/show', {
      announcement: AnnouncementTransformer.transform(announcement),
    })
  }

  async store({ request, response, session }: HttpContext) {
    const payload = await request.validateUsing(createAnnouncementValidator)
    const announcement = await Announcement.create(payload)

    session.flash('success', 'Announcement created')
    return response.redirect().toRoute('announcements.show', { id: announcement.id })
  }

  async update({ params, request, response, session }: HttpContext) {
    const announcement = await Announcement.findOrFail(params.id)

    const payload = await request.validateUsing(updateAnnouncementValidator)
    announcement.merge(payload)
    await announcement.save()

    session.flash('success', 'Announcement updated')
    return response.redirect().toRoute('announcements.show', { id: announcement.id })
  }

  async destroy({ params, response, session }: HttpContext) {
    const announcement = await Announcement.findOrFail(params.id)
    await announcement.delete()

    session.flash('success', 'Announcement deleted')
    return response.redirect().toRoute('announcements.index')
  }
}
```

```tsx title="inertia/pages/announcements/index.tsx"
import { Guard } from '~/utils/permissions'
import { Link } from '@adonisjs/inertia/react'
import { InertiaProps } from '~/types'
import { Data } from '@generated/data'

type PageProps = InertiaProps<{
  announcements: Data.Announcement[]
}>

export default function AnnouncementsIndex({ announcements }: PageProps) {
  return (
    <>
      <Guard for="announcement.create">
        <Link route="announcements.create">New Announcement</Link>
      </Guard>

      <ul>
        {announcements.map((a) => (
          <li key={a.id}>
            <Link route="announcements.show" routeParams={{ id: a.id }}>{a.title}</Link>
            <Guard for="announcement.update">
              <Link route="announcements.edit" routeParams={{ id: a.id }}>Edit</Link>
            </Guard>
          </li>
        ))}
      </ul>
    </>
  )
}
```
