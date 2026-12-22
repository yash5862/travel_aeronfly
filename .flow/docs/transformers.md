# Transformers: Inertia React

## Contents

Read when authoring a transformer that shapes data into Inertia React page props.

- Scaffolding a transformer
- Shaping fields and related data
- Returning one item, many items, or paginated data
- Typing page props through generated data types
- Formatting values and request-scoped data
- Using variants or deeper graphs when needed

## Recommended Defaults

- Generate transformers with `node ace make:transformer <name>`.
- Author one transformer per resource.
- Type `BaseTransformer<TResource>` to the input shape.
- Define the response shape in `toObject()`.
- Return `this.pick(this.resource, [...])` directly for pure column whitelists.
- Spread `...this.pick(...)` then add fields when the shape also computes or relates.
- Make `toObject()` async only when it awaits external work.
- Wrap Lucid relations in `RelatedTransformer.transform(this.whenLoaded(this.resource.<rel>))`. Missing preloads return `undefined` and Inertia omits the key.
- Preload every wrapped relation in the controller.
- Define variants as additional methods named `for<Purpose>()`. Spread `await this.toObject()` inside, then add or override fields.
- Select a variant with `Transformer.transform(resource).useVariant('forPurpose')` (type-checked).
- Build single resources and arrays with `Transformer.transform(...)` — handles both arities.
- Build paginated results with `Transformer.paginate(rows, meta)`. The page receives `{ data, metadata }`.
- Pass transformer output directly to `inertia.render('page', { key: Transformer.transform(...) })`.
- Validate request bodies with `await request.validateUsing(<validator>)` before transforming.
- Type page props with `InertiaProps<{ key: Data.<Resource> }>` (default) or `InertiaProps<{ key: Data.<Resource>.Variants['forX'] }>` (variant). Import `InertiaProps` from `~/types`, `Data` from `@generated/data`.
- Format every user-facing value on the backend.
- Carry formatted values as `{ raw, formatted }`. The page renders `value.formatted` directly.
- Use `i18n.*` formatters for locale-aware values. Use `string.bytes.format(...)` from `@adonisjs/core/helpers/string` for byte sizes.
- Keep `raw` as the original type so the page can sort or compute on it.
- Reach `i18n` (or other request-scoped services) by marking `toObject()` with `@inject()` and accepting `(ctx: HttpContext)`.
- Pass per-request data through an extended constructor; pass it as the second argument to `Transformer.transform(resource, extra)`.
- Set `.depth(n)` at the top-level call site only when the prop exposes deeper graphs (default `1`). Preload every level.

## Valid Alternatives

- Use synchronous `toObject()` when every field derives from `this.resource` (and constructor extras) without awaits.
- Use a ternary on the relation reference (`this.resource.author ? UserTransformer.transform(this.resource.author) : null`) when the absent case must emit a non-`undefined` value.

## Avoid By Default

- Do not return `this.resource.serialize()` or `this.resource.toJSON()` from `toObject()` — explicit `this.pick(this.resource, [...])` whitelist.
- Do not access `this.resource.<rel>` directly when only some endpoints preload it — `this.whenLoaded(this.resource.<rel>)`.
- Do not branch shape inside `toObject()` via `if (variant === ...)` — define a `for<Purpose>()` method.
- Do not duplicate transformer shape inline at controller call sites — author one transformer per resource and route every render through it.
- Do not pre-instantiate (`new PostTransformer(post).toObject()`) — `Transformer.transform(...)`.
- Do not pass a paginator instance to `Transformer.transform(...)` — `Transformer.paginate(paginator.all(), paginator.getMeta())`.
- Do not raise `.depth(n)` to compensate for missing preloads — preload at the call site.
- Do not wrap transformer output in `serialize(...)` before `inertia.render(...)` — pass the static result directly.
- Do not redeclare page-prop shapes inline — `Data.<Resource>` from `@generated/data`.
- Do not import `Link` or `Form` from `@inertiajs/react` — `@adonisjs/inertia/react`.
- Do not hardcode URLs in `Link` / `Form` props — `urlFor('route.name', params)` from `~/client`.
- Do not call `Intl.*` or `toLocaleString` on a page — format on the backend, ship `{ raw, formatted }`.
- Do not read form / JSON body fields via `request.only(...)`, `request.all(...)`, `request.body()`, or ad hoc `request.input(...)` reads — `request.validateUsing(<validator>)`.
- Do not stuff per-request data into `this.resource` — use a custom constructor argument.

## Invalid Patterns

- Do not return a Lucid model directly from a controller (`return post`) — `inertia.render('page', { post: PostTransformer.transform(post) })`.
- Do not return `JSON.stringify(model)` or any raw model from an Inertia React controller — `inertia.render(...)` with a transformer prop.
- Do not access an unwrapped `this.resource.<rel>` when the query did not preload it — preload or wrap with `this.whenLoaded(...)`.
- Do not issue database queries inside a transformer — preload at the call site, read via `this.whenLoaded(...)`.
- Do not validate inbound request data with a transformer — `request.validateUsing(<validator>)`.
- Do not call `.depth(...)` on a nested transformer expecting it to override — depth is set once at the entry point and cascades.

## Recipes

### Generate a transformer

```bash
node ace make:transformer post
```

### Whitelist columns

```ts title="app/transformers/post_transformer.ts"
import Post from '#models/post'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class PostTransformer extends BaseTransformer<Post> {
  toObject() {
    return this.pick(this.resource, ['id', 'title', 'content', 'createdAt', 'updatedAt'])
  }
}
```

### Compose a relation through `whenLoaded`

```ts title="app/transformers/post_transformer.ts"
import Post from '#models/post'
import UserTransformer from '#transformers/user_transformer'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class PostTransformer extends BaseTransformer<Post> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'title', 'content', 'createdAt', 'updatedAt']),
      author: UserTransformer.transform(this.whenLoaded(this.resource.author)),
    }
  }
}
```

### Render a single resource

```ts title="app/controllers/posts_controller.ts"
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async show({ inertia, params }: HttpContext) {
    const post = await Post.query().where('id', params.id).preload('author').firstOrFail()
    return inertia.render('posts/show', { post: PostTransformer.transform(post) })
  }
}
```

```tsx title="inertia/pages/posts/show.tsx"
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  post: Data.Post
}>

export default function PostShow({ post }: PageProps) {
  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.content}</p>
      {post.author && <small>by {post.author.fullName}</small>}
    </article>
  )
}
```

### Render an array

```ts title="app/controllers/posts_controller.ts"
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async index({ inertia }: HttpContext) {
    const posts = await Post.query().preload('author').orderBy('created_at', 'desc')
    return inertia.render('posts/index', { posts: PostTransformer.transform(posts) })
  }
}
```

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  posts: Data.Post[]
}>

export default function PostsIndex({ posts }: PageProps) {
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.id}>
          <Link route="posts.show" routeParams={{ id: post.id }}>
            {post.title}
          </Link>
        </li>
      ))}
    </ul>
  )
}
```

### Render a paginator

```ts title="app/controllers/posts_controller.ts"
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async index({ inertia, request }: HttpContext) {
    const page = request.input('page', 1)
    const posts = await Post.query()
      .preload('author')
      .orderBy('created_at', 'desc')
      .paginate(page, 20)

    return inertia.render('posts/index', {
      posts: PostTransformer.paginate(posts.all(), posts.getMeta()),
    })
  }
}
```

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { Data } from '@generated/data'
import { InertiaProps, Paginated } from '~/types'

type PageProps = InertiaProps<{
  posts: Paginated<Data.Post>
}>

export default function PostsIndex({ posts }: PageProps) {
  return (
    <>
      <ul>
        {posts.data.map((post) => (
          <li key={post.id}>
            <Link route="posts.show" routeParams={{ id: post.id }}>
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
      <nav>
        Page {posts.metadata.currentPage} of {posts.metadata.lastPage}
        {posts.metadata.nextPageUrl && <Link href={posts.metadata.nextPageUrl}>Next</Link>}
      </nav>
    </>
  )
}
```

### Format values as `{ raw, formatted }`

```ts title="app/transformers/post_transformer.ts"
import Post from '#models/post'
import { inject } from '@adonisjs/core'
import { HttpContext } from '@adonisjs/core/http'
import { BaseTransformer } from '@adonisjs/core/transformers'
import string from '@adonisjs/core/helpers/string'

export default class PostTransformer extends BaseTransformer<Post> {
  @inject()
  async toObject({ i18n }: HttpContext) {
    return {
      ...this.pick(this.resource, ['id', 'title', 'content']),
      publishedAt: {
        raw: this.resource.publishedAt.toISO(),
        formatted: i18n.formatDate(this.resource.publishedAt, { dateStyle: 'medium' }),
      },
      price: {
        raw: this.resource.price,
        formatted: i18n.formatCurrency(this.resource.price, { currency: 'USD' }),
      },
      attachmentSize: {
        raw: this.resource.attachmentSize,
        formatted: string.bytes.format(this.resource.attachmentSize),
      },
    }
  }
}
```

```tsx title="inertia/pages/posts/show.tsx"
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  post: Data.Post
}>

export default function PostShow({ post }: PageProps) {
  return (
    <article>
      <h1>{post.title}</h1>
      <small>Published {post.publishedAt.formatted}</small>
      <strong>{post.price.formatted}</strong>
      <p>Attachment: {post.attachmentSize.formatted}</p>
      <p>{post.content}</p>
    </article>
  )
}
```

### Define a variant and select it

Variants spread the default shape so list and detail share a base. The variant call site preloads the extra relations.

```ts title="app/transformers/post_transformer.ts"
import Post from '#models/post'
import CommentTransformer from '#transformers/comment_transformer'
import UserTransformer from '#transformers/user_transformer'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class PostTransformer extends BaseTransformer<Post> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'title', 'createdAt', 'updatedAt']),
      author: UserTransformer.transform(this.whenLoaded(this.resource.author)),
    }
  }

  async forDetailedView() {
    return {
      ...(await this.toObject()),
      content: this.resource.content,
      comments: CommentTransformer.transform(this.whenLoaded(this.resource.comments)),
    }
  }
}
```

```ts title="app/controllers/posts_controller.ts"
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async show({ inertia, params }: HttpContext) {
    const post = await Post.query()
      .where('id', params.id)
      .preload('author')
      .preload('comments', (q) => q.preload('author'))
      .firstOrFail()

    return inertia.render('posts/show', {
      post: PostTransformer.transform(post).useVariant('forDetailedView'),
    })
  }
}
```

```tsx title="inertia/pages/posts/show.tsx"
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  post: Data.Post.Variants['forDetailedView']
}>

export default function PostShow({ post }: PageProps) {
  return (
    <article>
      <h1>{post.title}</h1>
      <div dangerouslySetInnerHTML={{ __html: post.content }} />
      <ul>
        {post.comments?.map((comment) => (
          <li key={comment.id}>{comment.body}</li>
        ))}
      </ul>
    </article>
  )
}
```

### Pass per-request data through a custom constructor

```ts title="app/transformers/post_transformer.ts"
import Post from '#models/post'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class PostTransformer extends BaseTransformer<Post> {
  constructor(
    resource: Post,
    protected likedPostIds: number[]
  ) {
    super(resource)
  }

  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'title', 'content', 'createdAt']),
      isLiked: this.likedPostIds.includes(this.resource.id),
    }
  }
}
```

```ts title="app/controllers/posts_controller.ts"
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async index({ auth, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    const liked = await user.related('likedPosts').query().select('id')
    const likedIds = liked.map((row) => row.id)

    const posts = await Post.query().orderBy('created_at', 'desc')
    return inertia.render('posts/index', {
      posts: PostTransformer.transform(posts, likedIds),
    })
  }
}
```

### Render a non-Lucid source

`this.pick` works on plain objects; relation helpers do not apply.

```ts title="app/transformers/health_check_transformer.ts"
import { BaseTransformer } from '@adonisjs/core/transformers'

export type HealthCheck = {
  service: string
  status: 'ok' | 'degraded' | 'down'
  latencyMs: number
  checkedAt: Date
  internalNotes: string
}

export default class HealthCheckTransformer extends BaseTransformer<HealthCheck> {
  toObject() {
    return {
      ...this.pick(this.resource, ['service', 'status', 'latencyMs', 'checkedAt']),
      healthy: this.resource.status === 'ok',
    }
  }
}
```

```ts title="app/controllers/health_controller.ts"
import HealthCheckTransformer, {
  type HealthCheck,
} from '#transformers/health_check_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class HealthController {
  async show({ inertia }: HttpContext) {
    const check: HealthCheck = {
      service: 'api',
      status: 'ok',
      latencyMs: 12,
      checkedAt: new Date(),
      internalNotes: 'omitted from props',
    }

    return inertia.render('health/show', {
      check: HealthCheckTransformer.transform(check),
    })
  }
}
```

### Raise relationship depth

Default `1`. Set at the top-level call site; cascades to nested transformers and cannot be overridden.

```ts title="app/controllers/users_controller.ts"
import User from '#models/user'
import UserTransformer from '#transformers/user_transformer'
import type { HttpContext } from '@adonisjs/core/http'

export default class UsersController {
  async show({ inertia, params }: HttpContext) {
    const user = await User.query()
      .where('id', params.id)
      .preload('posts', (q) => q.preload('comments'))
      .firstOrFail()

    return inertia.render('users/show', {
      user: UserTransformer.transform(user).depth(2),
    })
  }
}
```
