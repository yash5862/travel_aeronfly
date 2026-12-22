# Pagination: Inertia React

## Contents

Read when an Inertia React page shows paginated data.

- Running paginated queries
- Reading and bounding page input
- Preloading and paginating related data
- Typing paginator-backed page props
- Building pagination links and preserving list state

## Recommended Defaults

- Paginate via `.paginate(page, perPage)` on the database, model, or relationship query builder. `perPage` defaults to `20`.
- `Model.query().paginate(...)` returns a `ModelPaginator` of typed model instances; `db.from(...).paginate(...)` returns a `SimplePaginator` of plain objects. Both extend `Array`.
- Pair every `.paginate(...)` with an explicit `.orderBy(...)`. Without stable ordering, rows can repeat or skip across pages.
- Read `page` from `request.input('page', 1)`. Bound `perPage` via `Math.min(Number(request.input('perPage', 20)), 100)`.
- Preload every relationship the transformer reads before `.paginate(...)`.
- Pass paginator output to `inertia.render(...)` via `Transformer.paginate(paginator.all(), paginator.getMeta())`. The Inertia adapter resolves the transformer output directly into `{ data, metadata }`.
- Use `paginator.getMeta()` for serialization. Use instance properties (`currentPage`, `lastPage`, `total`, `hasTotal`, `hasPages`, `hasMorePages`, `isEmpty`) for branching on the server.
- Type page props with `InertiaProps<{ ... }>` from `~/types`. Reference row types from `Data.*` via `import { Data } from '@generated/data'`.
- Define `Paginated<T>` once in `inertia/types.ts` and import it from every paginated page. Re-declaring `{ data, metadata }` inline drifts the metadata type.
- Import `Link` and `Form` from `@adonisjs/inertia/react`. Use the `route` prop — the wrapper derives HTTP method from the route definition.
- Build page-number and filter-preserving links via `urlFor('route.name', params, { qs: { page, ...filters } })` from `~/client`.
- Paginate relationships by lazy-loading on a fetched parent: `parent.related('rel').query().paginate(...)`. Works on `hasMany`, `manyToMany`, `hasManyThrough`.

## Valid Alternatives

- Iterate the paginator directly — it extends `Array` (`for (const row of paginator)`, `paginator.map(...)`). Call `.all()` when handing the rows array to a downstream helper such as `Transformer.paginate(paginator.all(), paginator.getMeta())`.

## Avoid By Default

- Do not call `.paginate(...)` without an `.orderBy(...)` — pair every paginated query with an explicit order.
- Do not accept unbounded user-supplied `perPage` — clamp via `Math.min(Number(request.input('perPage', 20)), <max>)`.
- Do not pass paginator output to `inertia.render` without a transformer — the `Data.*` generated types rely on transformer output.
- Do not hand-construct page URLs — use `urlFor('route.name', params, { qs: { ... } })` so the route name stays authoritative.

## Invalid Patterns

- Do not call `.paginate(...)` inside a `preload` callback — `preload` cannot express per-parent page boundaries; it throws. Lazy-load the paginated relationship on the specific parent.
- Do not call `.paginate(...)` on `belongsTo` or `hasOne` — they resolve to at most one record; it throws.
- Do not wrap the paginator with `serialize(...)` before passing to `inertia.render` — the Inertia adapter consumes transformer output directly; wrapping double-serializes and breaks the `Data.*` contract.
- Do not import `Link` or `Form` from `@inertiajs/react` — use `@adonisjs/inertia/react` so route names and type-safe params resolve.
- Do not use `InferPageProps` from `@adonisjs/inertia/types` — not supported in AdonisJS v7. Type page props with `InertiaProps<{ ... }>` from `~/types` and `Data.*` from `@generated/data`.
- Do not re-declare the `{ data: T[], metadata: { ... } }` paginator shape inline in each page — define `Paginated<T>` once in `inertia/types.ts` and reuse it.

## Recipes

### Define `Paginated<T>` once in `inertia/types.ts`

Add the helper alongside `InertiaProps`. Every page that consumes a paginated prop imports it from here.

```ts title="inertia/types.ts"
export type Paginated<T> = {
  data: T[]
  metadata: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
    firstPage: number
    firstPageUrl: string
    lastPageUrl: string
    nextPageUrl: string | null
    previousPageUrl: string | null
  }
}
```

### Paginate a list endpoint

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'

export default class PostsController {
  async index({ request, inertia }: HttpContext) {
    const page = Number(request.input('page', 1))
    const perPage = Math.min(Number(request.input('perPage', 20)), 100)
    const status = request.input('status')

    const posts = await Post
      .query()
      .if(status, (query) => query.where('status', status))
      .preload('author')
      .orderBy('created_at', 'desc')
      .paginate(page, perPage)

    return inertia.render('posts/index', {
      posts: PostTransformer.paginate(posts.all(), posts.getMeta()),
      status: status ?? null,
    })
  }
}
```

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { urlFor } from '~/client'
import { InertiaProps, Paginated } from '~/types'
import { Data } from '@generated/data'

type PageProps = InertiaProps<{
  posts: Paginated<Data.Post>
  status: string | null
}>

export default function PostsIndex({ posts, status }: PageProps) {
  const { data, metadata } = posts
  const qs = status ? { status } : {}

  return (
    <>
      <ul>
        {data.map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>

      {metadata.lastPage > 1 && (
        <nav>
          {metadata.currentPage > 1 && (
            <Link
              href={urlFor('posts.index', {}, { qs: { ...qs, page: metadata.currentPage - 1 } })}
            >
              Previous
            </Link>
          )}
          <span>
            Page {metadata.currentPage} of {metadata.lastPage}
          </span>
          {metadata.currentPage < metadata.lastPage && (
            <Link
              href={urlFor('posts.index', {}, { qs: { ...qs, page: metadata.currentPage + 1 } })}
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  )
}
```

### Paginate a sub-resource for a detail page

```ts title="app/controllers/post_comments_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import PostTransformer from '#transformers/post_transformer'
import CommentTransformer from '#transformers/comment_transformer'

export default class PostCommentsController {
  async index({ params, request, inertia }: HttpContext) {
    const post = await Post.findOrFail(params.postId)
    const page = Number(request.input('page', 1))

    const comments = await post
      .related('comments')
      .query()
      .preload('author')
      .orderBy('created_at', 'desc')
      .paginate(page, 20)

    return inertia.render('posts/show', {
      post: PostTransformer.transform(post),
      comments: CommentTransformer.paginate(comments.all(), comments.getMeta()),
    })
  }
}
```

```tsx title="inertia/pages/posts/show.tsx"
import { Link } from '@adonisjs/inertia/react'
import { urlFor } from '~/client'
import { InertiaProps, Paginated } from '~/types'
import { Data } from '@generated/data'

type PageProps = InertiaProps<{
  post: Data.Post
  comments: Paginated<Data.Comment>
}>

export default function PostShow({ post, comments }: PageProps) {
  const { data, metadata } = comments

  return (
    <>
      <h1>{post.title}</h1>

      <ul>
        {data.map((comment) => (
          <li key={comment.id}>{comment.body}</li>
        ))}
      </ul>

      {metadata.lastPage > 1 && (
        <nav>
          {metadata.currentPage > 1 && (
            <Link
              href={urlFor(
                'post_comments.index',
                { postId: post.id },
                { qs: { page: metadata.currentPage - 1 } }
              )}
            >
              Previous
            </Link>
          )}
          {metadata.currentPage < metadata.lastPage && (
            <Link
              href={urlFor(
                'post_comments.index',
                { postId: post.id },
                { qs: { page: metadata.currentPage + 1 } }
              )}
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  )
}
```
