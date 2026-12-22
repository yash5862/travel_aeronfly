# Model Relationships

## Contents

Read when connecting models or working through related data.

- Declaring relationships and key overrides
- Loading related records
- Filtering parents by relationship conditions
- Reading related aggregates
- Creating, attaching, detaching, and syncing through relationships
- Applying relationship-wide query behavior

## Recommended Defaults

- Declare relationships in the model file under `app/models/`, never in the generated schema class. Regenerating `database/schema.ts` does not touch relationships.
- Anchor directional naming to where the foreign key lives: `belongsTo` (your model holds the FK), `hasOne` (another model's FK points at you, at most one row per parent), `hasMany` (another model's FK points at you, many rows per parent), `manyToMany` (pivot table), `hasManyThrough` (traversal through an intermediate model). Declare both sides so traversal works in either direction.
- Pass related models as a function returning the class (`() => User`) so resolution is deferred until after every module has loaded. Direct class references cause circular-import failures.
- Import decorators from `@adonisjs/lucid/orm`: `@belongsTo`, `@hasOne`, `@hasMany`, `@manyToMany`, `@hasManyThrough`. Import type helpers from `@adonisjs/lucid/types/relations`: `BelongsTo`, `HasOne`, `HasMany`, `ManyToMany`, `HasManyThrough`.
- Use the default key conventions and override only the single key that diverges:
  - `belongsTo(() => User)` — `foreignKey: 'userId'` on this model, `localKey: 'id'` on `User`.
  - `hasOne(() => Profile)` — `foreignKey: 'userId'` on `Profile`, `localKey: 'id'` on this model.
  - `hasMany(() => Post)` — `foreignKey: 'userId'` on `Post`, `localKey: 'id'` on this model.
  - `manyToMany(() => Skill)` — `pivotForeignKey: 'user_id'`, `pivotRelatedForeignKey: 'skill_id'`, `pivotTable: 'skill_user'` (alphabetical snake_case), `localKey: 'id'`, `relatedKey: 'id'`.
  - `hasManyThrough([() => Post, () => User])` — `foreignKey: 'userId'` on `User` (this-to-through), `throughForeignKey: 'userId'` on `Post` (through-to-related), `throughLocalKey: 'id'` on `User`, `localKey: 'id'` on this model.
- Shared decorator options (every relationship type): `foreignKey`, `localKey`, `onQuery(query)` (callback applied to every read query — `preload`, `related(name).query()`, and the subqueries used by `has`, `whereHas`, `withCount`, `withAggregate`; does **not** fire on writes), `meta`.
- `hasManyThrough` extras: `throughForeignKey`, `throughLocalKey`.
- `manyToMany` extras: `pivotTable`, `pivotForeignKey`, `relatedKey`, `pivotRelatedForeignKey`, `pivotColumns: [...]` (selected on every read), `pivotTimestamps: true | { createdAt?: string | false, updatedAt?: string | false }`. Both sides must agree on the pivot table name and pivot-column settings.
- Load parents with their relations in one pass via `Model.query().preload(name, cb?)` — one extra query regardless of parent count, decorator overrides and `onQuery` hooks apply.
- Read a single parent's relations via `parent.related(name).query()` when the parent is already in memory — FK filter, `localKey` / `foreignKey` overrides, and `onQuery` hooks apply automatically.
- For "top N per parent" inside a preload, use `query.groupLimit(n).groupOrderBy(col, dir)` — uses window functions. A plain `.limit(n)` inside a preload caps total rows across parents combined, not n per parent.
- Filter parents by related presence with the `has` / `whereHas` family: `has(name)`, `andHas`, `orHas`, `has(name, operator, count)`, `doesntHave`, `andDoesntHave`, `orDoesntHave`, `whereHas(name, cb)`, `andWhereHas`, `orWhereHas`, `whereDoesntHave(name, cb)`, `andWhereDoesntHave`, `orWhereDoesntHave`. The count-operator form (`has('posts', '>=', 5)`) applies to plural relationships (`hasMany`, `manyToMany`, `hasManyThrough`).
- Load counts and aggregates into `$extras` via `query.withCount(name, cb?)` (default alias `<snake_relation>_count`; override with `.as('customName')` inside the callback) and `query.withAggregate(name, cb)` (alias required via `.as('name')` on the aggregate call).
- Apply `onQuery` for filters that must always apply on reads (hiding soft-deleted rows, default ordering). Do not rely on `onQuery` for write paths — it does not fire on `attach`, `save`, `create`, `associate`, `sync`.
- Persist through the relationship instead of setting the foreign key by hand. Methods on `related(name)` by relationship type:
  - `belongsTo`: `associate(instance)`, `dissociate()`.
  - `hasOne`: `save(instance)`, `create(values)`, `firstOrCreate(search, values?)`, `updateOrCreate(search, values)`.
  - `hasMany`: `save`, `saveMany`, `create`, `createMany`, `firstOrCreate`, `updateOrCreate`, `fetchOrCreateMany(key, rows)`, `updateOrCreateMany(key, rows)`.
  - `manyToMany`: `attach(ids | mapOfPivots)`, `detach(ids?)`, `sync(targetSet, performDetach?)`, `save(instance, performSync?, pivot?)`, `saveMany(instances, performSync?, pivotAttrs[])`, `create(values, pivot?)`, `createMany(rowsArray, pivotArray?)`.
  - `hasManyThrough`: read-only — persist through the intermediate relationship.
- Every persistence helper wraps its work in a managed transaction, sets the foreign key from the parent automatically, and rolls back on failure.
- Use `sync(targetSet)` when reconciling pivot state against a full target set (form submit with a multi-select, bulk updates). `targetSet` can be an array of ids or an object whose keys are ids and whose values are pivot attributes. `sync(targetSet, false)` skips the delete step (idempotent attach + update). Use `attach` / `detach` for incremental changes.
- Read pivot data from `$extras.pivot_<column>` on each related instance. Pivot timestamps land at `$extras.pivot_created_at` / `$extras.pivot_updated_at` (or your custom column names) when `pivotTimestamps` is enabled.
- For pivot-aware reads, use `wherePivot` / `andWherePivot` / `orWherePivot`, `whereNotPivot`, `whereInPivot` / `whereNotInPivot` (and OR variants) on the relationship query — regular `where` clauses target the related model's columns. Use `.pivotColumns([...])` per query for one-off pivot fields. Use `related(name).pivotQuery()` for pivot-only counts or updates without loading related rows.
- Coordinate preloads with serialization: every relationship a transformer reads must be preloaded.

## Valid Alternatives

- Use a callback on `preload(name, cb)` for per-query tweaks; reach for decorator `onQuery` only when the filter must apply to every read.
- Use incremental `attach` / `detach` instead of `sync` when the change set is small and the full target is unknown.
- Use per-query `.pivotColumns([...])` for one-off pivot fields not worth declaring on the decorator.
- Use `save(instance)` when the related row was built in code; use `create(values)` when only plain attributes exist.

## Avoid By Default

- Do not use `.limit(n)` inside a preload when the intent is "n per parent" — `groupLimit(n).groupOrderBy(col, dir)`.
- Do not assign foreign keys by hand on a new instance when the parent is known — `parent.related('rel').create(...)` or `.save(...)` so the transaction and FK assignment happen together.
- Do not query a related model by filtering its foreign key by hand when the parent is already in memory and a decorator exists — `Related.query().where('parentId', parent.id)` skips `onQuery`, hardcodes the key, and re-derives a link the decorator already encodes. Use `parent.related('rel').query()` instead. Same rule for `.first()` / `.firstOrFail()` lookups.
- Do not use `attach` when reconciling against a full target set — `sync(targetSet)`.
- Do not call `preload` purely to count rows — `withCount`.
- Do not declare a relationship on one side only — declare both sides so traversal works from either model.

## Invalid Patterns

- Do not call `paginate(...)` inside a preload callback — throws. Lazy-load the relationship on the specific parent.
- Do not call `paginate(...)` on `belongsTo` or `hasOne` — they resolve to at most one row; paginate the parent query instead.
- Do not call persistence methods on `hasManyThrough` (`create`, `save`, `attach`, `sync`) — read-only; persist through the intermediate relationship.
- Do not pass a class reference directly to a decorator (`@hasMany(Post)`) — `() => Post` to defer resolution and avoid circular imports.
- Do not import relationship types from internal `src/...` paths — `@adonisjs/lucid/types/relations`.
- Do not expect `onQuery` to fire on writes (`attach`, `save`, `create`, `associate`, `sync`) — read queries only.

## Recipes

### Declare a `belongsTo` on the owning side

```ts title="app/models/post.ts"
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { PostSchema } from '#database/schema'
import User from '#models/user'

export default class Post extends PostSchema {
  @belongsTo(() => User)
  declare author: BelongsTo<typeof User>
}
```

### Declare a `hasOne` on the referenced side

Enforce "one row per parent" at the DB layer — add `.unique()` on the FK in the related table's migration.

```ts title="app/models/user.ts"
import { hasOne } from '@adonisjs/lucid/orm'
import type { HasOne } from '@adonisjs/lucid/types/relations'
import { UserSchema } from '#database/schema'
import Profile from '#models/profile'

export default class User extends UserSchema {
  @hasOne(() => Profile)
  declare profile: HasOne<typeof Profile>
}
```

### Declare a `hasMany` with its `belongsTo` inverse

```ts title="app/models/user.ts"
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { UserSchema } from '#database/schema'
import Post from '#models/post'

export default class User extends UserSchema {
  @hasMany(() => Post)
  declare posts: HasMany<typeof Post>
}
```

```ts title="app/models/post.ts"
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { PostSchema } from '#database/schema'
import User from '#models/user'

export default class Post extends PostSchema {
  @belongsTo(() => User)
  declare author: BelongsTo<typeof User>
}
```

### Declare a `manyToMany` with pivot columns and timestamps

Both sides must agree on `pivotTable` and pivot-column settings. `pivotTimestamps: true` uses `created_at` / `updated_at`; pass an object to rename or disable one side.

```ts title="app/models/user.ts"
import { manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import { UserSchema } from '#database/schema'
import Skill from '#models/skill'

export default class User extends UserSchema {
  @manyToMany(() => Skill, {
    pivotTable: 'user_skills',
    pivotColumns: ['proficiency', 'last_used_at'],
    pivotTimestamps: true,
  })
  declare skills: ManyToMany<typeof Skill>
}
```

```ts title="app/models/skill.ts"
import { manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import { SkillSchema } from '#database/schema'
import User from '#models/user'

export default class Skill extends SkillSchema {
  @manyToMany(() => User, {
    pivotTable: 'user_skills',
    pivotColumns: ['proficiency', 'last_used_at'],
    pivotTimestamps: true,
  })
  declare users: ManyToMany<typeof User>
}
```

### Declare `hasManyThrough`

Tuple order: `[TargetModel, IntermediateModel]`. Read-only — writes go through the intermediate.

```ts title="app/models/country.ts"
import { hasManyThrough } from '@adonisjs/lucid/orm'
import type { HasManyThrough } from '@adonisjs/lucid/types/relations'
import { CountrySchema } from '#database/schema'
import Post from '#models/post'
import User from '#models/user'

export default class Country extends CountrySchema {
  @hasManyThrough([() => Post, () => User])
  declare posts: HasManyThrough<typeof Post>
}
```

```ts
const user = await country.related('users').query().firstOrFail()
await user.related('posts').create({ title: 'Hello' })
```

### Override foreign or local keys

```ts
@belongsTo(() => User, { foreignKey: 'authorId', localKey: 'id' })
declare author: BelongsTo<typeof User>

@hasMany(() => Post, { foreignKey: 'authorId' })
declare posts: HasMany<typeof Post>

@manyToMany(() => Skill, {
  pivotTable: 'user_skills',
  pivotForeignKey: 'account_id',
  pivotRelatedForeignKey: 'ability_id',
})
declare skills: ManyToMany<typeof Skill>
```

### Apply an `onQuery` soft-delete filter

Fires on every read (preload, lazy query, `has` / `whereHas` / `withCount` / `withAggregate` subqueries). Does NOT fire on writes — `save` / `create` / `attach` still operate on the full table.

```ts
@hasMany(() => Post, {
  onQuery: (query) => query.whereNull('deleted_at'),
})
declare posts: HasMany<typeof Post>
```

### Eager load with `preload`

```ts
const users = await User.query().preload('posts')

await User.query().preload('posts', (postsQuery) => {
  postsQuery.where('is_published', true).orderBy('created_at', 'desc')
})

await User.query().preload('posts', (postsQuery) => {
  postsQuery.preload('comments', (commentsQuery) => {
    commentsQuery.preload('author')
  })
})
```

### Load top-N per parent

Window-function-based; only valid inside a preload callback. A plain `.limit(n)` caps total rows across all parents combined.

```ts
await User.query().preload('posts', (postsQuery) => {
  postsQuery.groupLimit(5).groupOrderBy('created_at', 'desc')
})
```

### Lazy-load from an instance

`.limit(n)` behaves normally — query runs against one parent.

```ts
const user = await User.findOrFail(params.id)
const recentPosts = await user
  .related('posts')
  .query()
  .orderBy('created_at', 'desc')
  .limit(5)
```

### Filter parents by related presence

```ts
// Users with at least one post
const authors = await User.query().has('posts')

// Users with five or more posts
const prolific = await User.query().has('posts', '>=', 5)

// Users with at least one published post in the last 30 days
const recent = await User.query().whereHas('posts', (postsQuery) => {
  postsQuery
    .where('is_published', true)
    .where('created_at', '>', DateTime.now().minus({ days: 30 }).toSQL())
})
```

### Count or aggregate related rows

Default `withCount` alias `<snake_relation>_count`. Rename with `.as(...)` in the callback. `withAggregate` always requires `.as(...)`.

```ts
const users = await User
  .query()
  .withCount('posts')
  .withCount('posts', (query) => {
    query.where('is_published', true).as('publishedPostsCount')
  })
  .withAggregate('posts', (query) => {
    query.max('created_at').as('lastPostAt')
  })

users.forEach((user) => {
  console.log(user.$extras.posts_count, user.$extras.publishedPostsCount, user.$extras.lastPostAt)
})
```

### `belongsTo`: associate and dissociate

`associate` saves both rows in a managed transaction. `dissociate` nulls the FK (column must be nullable); the related row is not deleted.

```ts
const post = new Post()
post.title = 'Hello'
post.body = 'World'

const user = await User.findOrFail(authorId)
await post.related('author').associate(user)
// post is persisted with post.userId === user.id
```

```ts
const post = await Post.findOrFail(params.id)
await post.related('author').dissociate()
// post.userId is now null; the user row still exists
```

### `hasOne`: idempotent profile creation

`firstOrCreate({}, payload)` finds the single profile for this user if it exists, or creates one.

```ts
const user = await User.findOrFail(params.id)

const profile = await user.related('profile').firstOrCreate(
  {},
  { displayName: 'New user', bio: '' }
)
```

### `hasMany`: save, saveMany, create, createMany

All four set `post.userId` from the parent inside a managed transaction.

```ts
const user = await User.findOrFail(1)

// Save a prebuilt instance
const post = new Post()
post.title = 'Hello'
post.body = 'World'
await user.related('posts').save(post)

// Save many prebuilt instances
await user.related('posts').saveMany([draftA, draftB, draftC])

// Create from plain attributes
await user.related('posts').create({ title: 'Hello', body: 'World' })

// Create many from plain attributes
await user.related('posts').createMany([
  { title: 'First', body: '...' },
  { title: 'Second', body: '...' },
])
```

### `hasMany`: `fetchOrCreateMany` and `updateOrCreateMany` with a compound key

Pass an array of keys for compound-key lookups. FK is set from the parent automatically.

```ts
// Insert missing tags, leave existing ones untouched
await project.related('tags').fetchOrCreateMany('slug', [
  { slug: 'alpha', label: 'Alpha' },
  { slug: 'beta', label: 'Beta' },
])

// Update existing rows by the same key, insert missing ones
await project.related('tags').updateOrCreateMany('slug', [
  { slug: 'alpha', label: 'Alpha (updated)' },
  { slug: 'beta', label: 'Beta (updated)' },
])
```

### `manyToMany`: attach, detach, sync

```ts
const user = await User.findOrFail(1)

// Attach by ids
await user.related('skills').attach([1, 2, 3])

// Detach specific ids, or everything when called without arguments
await user.related('skills').detach([2])
await user.related('skills').detach()

// Reconcile against a target set (inserts missing, updates changed, deletes extras)
await user.related('skills').sync([1, 2, 3])

// Attach + update without deleting extras (idempotent)
await user.related('skills').sync([4, 5], false)
```

### `manyToMany`: pivot attributes on attach, save, and create

`save` / `saveMany` second arg `performSync`: `true` (default) avoids duplicate pivot rows via a sync step; `false` does a plain attach (faster, fails on duplicates).

```ts
// Attach with per-relationship pivot attributes
await user.related('skills').attach({
  1: { proficiency: 5, notes: 'primary' },
  2: { proficiency: 3 },
  3: {},
})

// sync with pivot attributes per id
await user.related('skills').sync({
  1: { proficiency: 5 },
  2: { proficiency: 3 },
})

// save an instance with pivot attributes
await user.related('skills').save(skill, true, { proficiency: 4 })

// saveMany with a parallel array of pivot attrs
await user.related('skills').saveMany(
  [skillA, skillB],
  true,
  [{ proficiency: 5 }, { proficiency: 3 }]
)

// create with pivot attributes
await user.related('skills').create(
  { name: 'TypeScript' },
  { proficiency: 4 }
)
```

### `manyToMany`: querying pivot columns

Regular `where` targets the related model. Use `wherePivot` family for pivot-table constraints.

```ts
const user = await User.findOrFail(params.id)

const experts = await user
  .related('skills')
  .query()
  .wherePivot('proficiency', 5)
  .whereInPivot('category', ['languages', 'frameworks'])
  .orderBy('name', 'asc')
```

For pivot-only reads without loading the related rows:

```ts
const expertCount = await user
  .related('skills')
  .pivotQuery()
  .wherePivot('proficiency', 5)
  .count('* as total')
```

### `manyToMany`: select additional pivot columns per query

`.pivotColumns([...])` supplements decorator pivot columns. Extras land on `$extras.pivot_<column>` for this query only.

```ts
await User.query().preload('skills', (skillsQuery) => {
  skillsQuery
    .wherePivot('proficiency', '>=', 3)
    .pivotColumns(['notes'])
})
```

### `hasManyThrough`: preload, filter, aggregate

Every read pathway works (`preload`, `related(name).query()`, `has` / `whereHas`, `withCount`, `withAggregate`). Read-only — write through the intermediate relationship.

```ts
const countries = await Country.query()
  .preload('posts', (postsQuery) => {
    postsQuery.where('is_published', true).orderBy('created_at', 'desc')
  })
  .withCount('posts', (query) => query.where('is_published', true).as('publishedPostsCount'))
  .whereHas('posts', (postsQuery) => postsQuery.where('is_published', true))
```
