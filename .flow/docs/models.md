# Models

## Contents

Read when authoring a Lucid model on top of generated schema classes.

- Creating and scaffolding model files
- Configuring model behavior and mixins
- Reading, creating, updating, deleting, and upserting records
- Using hooks, scopes, and column overrides
- Serializing models through transformers

## Recommended Defaults

- Models live in `app/models/<name>.ts` as a default-exported class extending the generated schema class from `#database/schema`.
- The schema class carries column definitions; the model carries behavior (relationships, hooks, scopes, getters, custom methods, column overrides).
- Treat `database/schema.ts` as a generated file. Never hand-edit.
- Scaffold via `node ace make:model <Name>`. Default scaffold for a new model: `--migration --controller --transformer`. Add `--factory` when seeding or testing is planned.
- Set static configuration only when it differs from defaults: `static table` (snake_case pluralization), `static primaryKey` (`'id'`), `static connection`, `static selfAssignPrimaryKey` (`false`).
- Apply mixins via `compose(Base, mixinFactory1(), mixinFactory2())` from `@adonisjs/core/helpers`. Last argument wins for overlapping members.
- Pass a lazy callback (`() => import('#models/user')`) when a config / preload / provider needs a model reference. Static imports at the top level pull Lucid decorators and the generated schema into the boot graph.
- Place enums and runtime constants in `app/values/<name>.ts`. Place pure type-only exports in `types/<name>.ts`.
- Use `await model.refresh()` after DB-side defaults or triggers populate columns.
- Use `model.useTransaction(trx)` to bind a freshly constructed instance to a transaction.
- Use `model.useConnection(name)` for per-request tenant resolution.
- For reads, use `findOrFail(pk)` / `firstOrFail()` when a missing row should surface as a 404. Use `findBy(col, val)` or `findBy({ col: val, ... })` for non-PK lookups (with `*OrFail` variants). Use `Model.query()` when the lookup needs ordering, joins, scopes, preloads, or conditional filters.
- For creates, use `Model.create(data)` for the full hook pipeline. `new Model() + save()` is the manual equivalent.
- Use `createMany(rows)` for small batches that need hooks; reach for `db.table(name).multiInsert(...)` when the batch is large and hooks are not required.
- For updates, load → mutate → `save()` so hooks and auto-timestamps run.
- Prefer `merge({...}).save()` over `fill({...}).save()` on a loaded instance. `fill` replaces the attribute bag; `merge` patches selected keys.
- Reach for bulk `Model.query().where(...).update({...})` only when the row should bypass hooks and auto-timestamps.
- For deletes, `await model.delete()` for hook-aware deletes. `Model.query().where(...).delete()` and `Model.truncate(cascade?)` bypass hooks.
- For upserts:
  - `firstOrCreate(search, create)` — find-or-create reads.
  - `firstOrNew(search, create)` — returns an unsaved instance when no match exists.
  - `updateOrCreate(search, save)` — always writes.
  - Batch helpers (`fetchOrCreateMany`, `fetchOrNewUpMany`, `updateOrCreateMany`) take `keyOrKeys` (compound key as array) and rows; wrap writes in a managed transaction.
- Pass `{ allowExtraProperties: true }` to `create` / `fill` / `merge` only when intentionally accepting unknown keys — default throws.
- Reserve `*Quietly` variants (`createQuietly`, `createManyQuietly`, `saveQuietly`, `deleteQuietly`) for seeders, migrations, and restore flows.
- Author hooks via decorators from `@adonisjs/lucid/orm` for model-intrinsic behavior.
- Use `Model.before(event, handler)` / `Model.after(event, handler)` (event names without prefix: `save`, `create`, `update`, `delete`, `find`, `fetch`, `paginate`) for cross-cutting concerns registered from a provider, plugin, or test setup.
- In any hook that mutates a column, check `model.$dirty.<column>` so the hook is idempotent across saves.
- Guard `after*` hooks that trigger external side effects (mail, queue, cache, webhook) with `model.$trx?.after('commit', fn)` and fall through to direct execution when `$trx` is undefined. `after*` fires before commit, so unguarded side effects can run while the row later rolls back.
- Define query scopes via `scope()` from `@adonisjs/lucid/orm` and assign to a static property. Apply via `Model.query().withScopes((scopes) => scopes.name(args))` (alias `apply(cb)`).
- Compose scopes by calling `query.withScopes(...)` from inside another scope callback, including inside `preload` callbacks.
- Override generated columns at the model level when the override applies to one model — redeclare with `@column({ ... })` on the property.
- Reach for schema rules in `database/schema_rules.ts` only when the override should affect every consumer.
- Store enum-shaped columns as a `tinyint` (or other integer type) backed by an exported `as const` object in `app/values/<name>.ts` that doubles as the runtime value and TypeScript type. Native database enum columns are painful to evolve.
- Serialize models through AdonisJS transformers extending `BaseTransformer` from `@adonisjs/core/transformers`.
- Use `Transformer.transform(resource)` for a single model or array. Use `Transformer.paginate(rows, meta)` for paginators.
- Implement `toObject()` (sync or async) using `this.pick(this.resource, [...])` for whitelisted keys.
- Define variants as extra methods (e.g., `forDetailedView`) and select with `.useVariant('forDetailedView')`.
- Deliver transformer output through `serialize(Transformer.transform(...))` for API responses, or pass directly to `inertia.render(page, { key: Transformer.transform(...) })`. Never `JSON.stringify(model)` for an API response.
- Always preload every relationship the transformer reads. Use `this.whenLoaded(relation)` in the transformer when some endpoints skip the preload.
- Format `@column.date` / `@column.dateTime` Luxon `DateTime` columns explicitly in the transformer with `.toFormat(...)` or `.toRelative()` only when the default ISO 8601 from `toJSON()` is not what the frontend needs.

## Valid Alternatives

- Use `fill` or `merge`. `fill` replaces the attribute bag; `merge` patches selected keys. On a loaded instance, prefer `merge`.
- Use static finders (`findBy`, `firstOrCreate`) or `Model.query().where(...).first()`. Reach for the query builder when the lookup needs ordering, joins, scopes, preloads, or conditional filters.
- Use `consume` / `prepare` or TypeScript getters / setters for transformations. `prepare` runs automatically on every insert and update; getters fit read-side derivations across multiple columns.
- Use decorator-registered hooks for model-intrinsic behavior, `Model.before('save', ...)` dynamic registration for provider-registered cross-cutting concerns.
- Use `static connection` for compile-time binding, runtime `model.useConnection(name)` for per-request tenant resolution.
- Use `Model.query().pojo()` when plain objects are wanted instead of model instances (skips `afterFind` / `afterFetch`).

## Avoid By Default

- Do not call `Model.all()` — `Model.query()` with ordering and limits.
- Do not run unconditional work inside a persistence hook — check `$dirty` first.
- Do not call `fill` on a loaded instance — `merge`.
- Do not hand-edit `database/schema.ts` — model-level override or a rule in `database/schema_rules.ts`.
- Do not use native database enum columns — `tinyint` with an exported `as const` object.
- Do not call `findMany` when input-order preservation matters — `Model.query().whereIn(...).orderBy(...)` or sort after the fetch.
- Do not use bulk `Model.query().update(...)` or `.delete()` when each row should run hooks or refresh auto-timestamps — load → mutate → `save()`.
- Do not fire external side effects from `after*` hooks without the `$trx` guard — `model.$trx?.after('commit', fn)`.
- Do not preload relationships from inside a hook — preloads belong in the controller or service query.
- Do not run async computation inside a getter — `pick` cannot resolve it; run async work inside an async `toObject` and spread the picked fields alongside the computed values.

## Invalid Patterns

- Do not export anything other than the model class from a model file — relocate enums, shared types, and helpers to `app/values/` or `types/`.
- Do not import a model at the top level of `config/*`, `start/*`, or any preload file — pass a lazy callback.
- Do not apply mixins via inheritance chaining (`class User extends Mixin(Base) {}`) or prototype mutation — `compose(Base, mixin1(), mixin2())`.
- Do not call `save()` on an instance after `delete()` — throws once `$isDeleted` is set.
- Do not assume `findMany` preserves the order of the input array.
- Do not pass keys that are not declared on the model to `create`, `fill`, or `merge` without `{ allowExtraProperties: true }` — throws.
- Do not read a relationship in a transformer that the query did not preload — `whenLoaded` or preload it.
- Do not serialize a model for an API response via `JSON.stringify(model)` — `serialize(Transformer.transform(resource))`.
- Do not set `static selfAssignPrimaryKey = true` without actually assigning the primary key before save.
- Do not re-declare a column on the model with an incompatible type — TypeScript enforces narrowing only.
- Do not treat bigint columns as JavaScript `number` — drivers may return strings; coerce at the edge.

## Recipes

### Scaffold a model with related artifacts

```sh
node ace make:model Post --migration --controller --transformer
```

### Configure a model

```ts title="app/models/user.ts"
import { UserSchema } from '#database/schema'

export default class User extends UserSchema {
  static table = 'app_users'
  static primaryKey = 'user_id'
  static connection = 'replica_read'
  static selfAssignPrimaryKey = true
}
```

### Apply mixins with `compose`

`compose(...)` returns a class that includes every mixin in order. The last argument's behavior wins when two mixins define the same member.

```ts title="app/models/user.ts"
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { UserSchema } from '#database/schema'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {}
```

### Lazy-load a model in a config or preload file

```ts title="config/auth.ts"
import { defineConfig } from '@adonisjs/auth'

export default defineConfig({
  authenticators: {
    web: {
      driver: 'session',
      provider: () => import('#models/user'),
    },
  },
})
```

### Add custom methods and derived getters

```ts title="app/models/subscription.ts"
import { DateTime } from 'luxon'
import { SubscriptionSchema } from '#database/schema'

export default class Subscription extends SubscriptionSchema {
  isActive(): boolean {
    return this.status === 'active' && this.expiresAt > DateTime.now()
  }

  async cancel(reason: string) {
    this.status = 'cancelled'
    this.cancellationReason = reason
    this.cancelledAt = DateTime.now()
    await this.save()
  }

  get daysRemaining(): number {
    return Math.max(0, Math.ceil(this.expiresAt.diff(DateTime.now(), 'days').days))
  }
}
```

### Override a column on one model

```ts title="app/models/post.ts"
import { column } from '@adonisjs/lucid/orm'
import { PostSchema } from '#database/schema'

type Metadata = Partial<{
  seoTitle: string
  description: string
  keywords: string[]
}>

export default class Post extends PostSchema {
  @column({
    consume: (value) => (typeof value === 'string' ? JSON.parse(value) : value),
    prepare: (value) => (typeof value === 'object' ? JSON.stringify(value) : value),
  })
  declare metadata: Metadata

  @column({ columnName: 'legacy_body' })
  declare body: string
}
```

### Store an enum as an integer

`PostStatus` doubles as the runtime value and the TypeScript type. The integer column stays portable across dialects.

```ts title="app/values/post_status.ts"
export const PostStatus = {
  DRAFT: 0,
  PUBLISHED: 1,
  ARCHIVED: 2,
} as const

export type PostStatus = (typeof PostStatus)[keyof typeof PostStatus]
```

```ts title="app/models/post.ts"
import { PostSchema } from '#database/schema'
import { PostStatus } from '#values/post_status'

export default class Post extends PostSchema {
  get isPublished(): boolean {
    return this.status === PostStatus.PUBLISHED
  }
}
```

### Regenerate a slug when the title changes

The `$dirty.title` check keeps the hook idempotent.

```ts title="app/models/post.ts"
import slugify from 'slugify'
import { beforeSave } from '@adonisjs/lucid/orm'
import { PostSchema } from '#database/schema'

export default class Post extends PostSchema {
  @beforeSave()
  static syncSlug(post: Post) {
    if (post.$dirty.title) {
      post.slug = slugify(post.title, { lower: true, strict: true })
    }
  }
}
```

### Guard deletes with `beforeDelete`

Throwing from a `before*` hook cancels the operation.

```ts title="app/models/project.ts"
import { beforeDelete } from '@adonisjs/lucid/orm'
import { ProjectSchema } from '#database/schema'

export default class Project extends ProjectSchema {
  @beforeDelete()
  static guardActiveProjects(project: Project) {
    if (project.status === 'active') {
      throw new Error('Active projects cannot be deleted')
    }
  }
}
```

### Soft-delete filtering via query hooks

Register on `beforeFind` and `beforeFetch` so single-row and multi-row reads both apply it. Cover `paginate` with `@beforePaginate` when needed.

```ts title="app/models/user.ts"
import { beforeFetch, beforeFind } from '@adonisjs/lucid/orm'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import { UserSchema } from '#database/schema'

export default class User extends UserSchema {
  @beforeFind()
  @beforeFetch()
  static excludeDeleted(query: ModelQueryBuilderContract<typeof User>) {
    query.whereNull('deleted_at')
  }
}
```

### Defer an `afterSave` side effect until commit

When the save runs outside a transaction, `$trx` is `undefined` and the job dispatches immediately. Inside a transaction, the dispatch waits for commit and is skipped on rollback.

```ts title="app/models/project.ts"
import queue from '@adonisjs/queue/services/queue'
import { afterSave } from '@adonisjs/lucid/orm'
import { ProjectSchema } from '#database/schema'

export default class Project extends ProjectSchema {
  @afterSave()
  static async enqueueIndexJob(project: Project) {
    const dispatch = () => queue.dispatch('projects.index', { id: project.id })

    if (project.$trx) {
      project.$trx.after('commit', dispatch)
    } else {
      await dispatch()
    }
  }
}
```

### Register a hook dynamically

For cross-cutting concerns living outside the model file — audit logging, metrics, plugin behavior, test setup.

```ts title="providers/app_provider.ts"
import auditLog from '#services/audit_log'
import Post from '#models/post'

export default class AppProvider {
  async boot() {
    Post.after('save', async (post) => {
      await auditLog.record('post.saved', { id: post.id })
    })
  }
}
```

### Define and apply query scopes

```ts title="app/models/post.ts"
import { DateTime } from 'luxon'
import { scope } from '@adonisjs/lucid/orm'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import { PostSchema } from '#database/schema'

type Builder = ModelQueryBuilderContract<typeof Post>

export default class Post extends PostSchema {
  static published = scope((query) => {
    query.where('publishedOn', '<=', DateTime.utc().toSQLDate())
  })

  static notDeleted = scope((query) => {
    query.whereNull('deletedAt')
  })

  static visibleTo = scope((scopeQuery, userId: number) => {
    const query = scopeQuery as Builder
    query.withScopes((scopes) => scopes.notDeleted()).where('authorId', userId)
  })
}
```

Apply scopes on the query builder:

```ts
const user = auth.getUserOrFail()
const posts = await Post
  .query()
  .withScopes((scopes) => {
    scopes.published()
    scopes.visibleTo(user.id)
  })
  .orderBy('publishedOn', 'desc')
```

Apply scopes inside a preload callback so preloaded relations stay consistent:

```ts
const users = await User
  .query()
  .preload('posts', (postsQuery) => postsQuery.withScopes((scopes) => scopes.published()))
```

### Upsert records

```ts
// Create if missing, return existing otherwise
const user = await User.firstOrCreate(
  { email: 'virk@adonisjs.com' },
  { fullName: 'Harminder Virk' }
)

// Always writes: updates existing or inserts new
await User.updateOrCreate(
  { email: 'virk@adonisjs.com' },
  { lastLoginAt: DateTime.now() }
)

// Batch create-if-missing, matched by a compound key
await Post.fetchOrCreateMany(['tenant_id', 'slug'], [
  { tenant_id: 1, slug: 'hello', body: '...' },
  { tenant_id: 1, slug: 'world', body: '...' },
])
```

### Refresh a model after DB-side defaults

```ts
const post = await Post.create({ title: 'Hello' })
// `slug` is generated by a database trigger
await post.refresh()
console.log(post.slug)
```

### Bind an instance to a transaction

Models loaded from a transaction-bound query already have `$trx` set; only freshly constructed instances need `useTransaction`.

```ts
import db from '@adonisjs/lucid/services/db'

await db.transaction(async (trx) => {
  const user = new User()
  user.email = 'virk@adonisjs.com'
  user.useTransaction(trx)
  await user.save()

  const profile = new Profile()
  profile.userId = user.id
  profile.useTransaction(trx)
  await profile.save()
})
```

### Serialize a model through a transformer

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'

export default class PostsController {
  async index({ serialize }: HttpContext) {
    const posts = await Post.query()
      .preload('author')
      .preload('tags')
      .orderBy('created_at', 'desc')

    return serialize(PostTransformer.transform(posts))
  }
}
```

```ts title="app/transformers/post_transformer.ts"
import { BaseTransformer } from '@adonisjs/core/transformers'
import Post from '#models/post'
import UserTransformer from '#transformers/user_transformer'
import TagTransformer from '#transformers/tag_transformer'

export default class PostTransformer extends BaseTransformer<Post> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'title', 'body', 'createdAt']),
      author: UserTransformer.transform(this.whenLoaded(this.resource.author)),
      tags: TagTransformer.transform(this.resource.tags),
    }
  }
}
```

### Serialize a paginator

```ts title="app/controllers/posts_controller.ts"
async index({ request, serialize }: HttpContext) {
  const page = request.input('page', 1)
  const posts = await Post.query()
    .preload('author')
    .orderBy('created_at', 'desc')
    .paginate(page, 20)

  return serialize(PostTransformer.paginate(posts.all(), posts.getMeta()))
}
```

For Inertia, pass the paginator result directly to `inertia.render` — the Inertia adapter resolves transformers.

```ts
return inertia.render('posts/index', {
  posts: PostTransformer.paginate(posts.all(), posts.getMeta()),
})
```

### Surface `withCount` and `withAggregate` via `$extras`

Coerce aggregate numerics at the edge since some drivers return strings.

```ts
const authors = await User.query()
  .withCount('posts')
  .withAggregate('posts', (query) => query.max('created_at').as('lastPostAt'))
```

```ts title="app/transformers/user_transformer.ts"
toObject() {
  return {
    ...this.pick(this.resource, ['id', 'email', 'fullName']),
    postsCount: Number(this.resource.$extras.posts_count ?? 0),
    lastPostAt: this.resource.$extras.lastPostAt ?? null,
  }
}
```

### Include many-to-many pivot columns

```ts title="app/models/user.ts"
import { manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import Skill from '#models/skill'
import { UserSchema } from '#database/schema'

export default class User extends UserSchema {
  @manyToMany(() => Skill, {
    pivotTable: 'user_skills',
    pivotColumns: ['proficiency', 'last_used_at'],
  })
  declare skills: ManyToMany<typeof Skill>
}
```

```ts title="app/transformers/skill_transformer.ts"
toObject() {
  return {
    ...this.pick(this.resource, ['id', 'name']),
    pivot: {
      proficiency: this.resource.$extras.pivot_proficiency,
      lastUsedAt: this.resource.$extras.pivot_last_used_at,
    },
  }
}
```

### Shape list vs detail with transformer variants

Pair the query's preload depth with the variant the endpoint selects.

```ts title="app/transformers/post_transformer.ts"
export default class PostTransformer extends BaseTransformer<Post> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'title', 'createdAt']),
      author: UserTransformer.transform(this.resource.author),
    }
  }

  async forDetailedView() {
    return {
      ...(await this.toObject()),
      body: this.resource.body,
      comments: CommentTransformer.transform(this.resource.comments),
    }
  }
}
```

```ts title="app/controllers/posts_controller.ts"
async show({ params, serialize }: HttpContext) {
  const post = await Post.query()
    .where('id', params.id)
    .preload('author')
    .preload('comments', (q) => q.preload('author'))
    .firstOrFail()

  return serialize(PostTransformer.transform(post).useVariant('forDetailedView'))
}
```
