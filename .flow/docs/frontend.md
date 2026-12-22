# Frontend: Inertia React

## Contents

Read when authoring or editing an Inertia React page, layout, form, component, or navigation flow.

- Creating and typing pages
- Reading shared props and attaching layouts
- Navigating and submitting forms
- Handling validation errors, uploads, and flash messages
- Refreshing optional or deferred data on demand
- Encoding list state in the URL
- Keeping pages SSR-safe and shared code organized

## Recommended Defaults

- Generate every page with `node ace make:page <path>`. Writes `inertia/pages/<path>.tsx` and registers it in the page-component resolver.
- Page files live at `inertia/pages/<route>.tsx`. `inertia.render('posts/show', ...)` resolves to `inertia/pages/posts/show.tsx`. Lowercase segments.
- Default-export one PascalCase React component per page file. Nothing else exports.
- Type page props with `InertiaProps<{...}>` from `~/types`. Inner generic carries the page slot; `InertiaProps` adds shared (`auth`, `flash`, `errors`, custom keys).
- Reference transformer-derived shapes via `Data.<Resource>` for defaults and `Data.<Resource>.Variants['forX']` for variants, both from `@generated/data`. Never redeclare inline.
- For paginated props, type as `Paginated<Data.<Resource>>` from `~/types`. Read rows from `posts.data`, pagination from `posts.metadata`.
- Define `Paginated<T>` once in `inertia/types.ts` alongside `InertiaProps`. Every paginated page imports it.
- Augment `SharedProps` from `@adonisjs/inertia/types` once with `InferSharedProps<InertiaMiddleware>`. After this, `InertiaProps<{...}>` and `usePage().props` both carry the typed shared shape — no inline generics, no per-component redeclarations.
- Inside non-page components, read shared props with `usePage().props` from `@inertiajs/react`. Pages use their `InertiaProps`-typed slot, not `usePage`.
- For pages with multiple independent forms, scope errors with `<Form errorBag="<name>">`. Errors nest under that key — `errors.<name>.<field>`.
- Optional props (`inertia.optional(...)`) arrive `undefined` and stay `undefined` until requested via `router.reload({ only: ['<key>'] })`. Trigger from a user gesture.
- Navigate with `<Link route="route.name" routeParams={{ ...params }}>` from `@adonisjs/inertia/react`. Method derives from the route — never pass `method` with `route`.
- For URLs needing a query string, use `<Link href={urlFor('route.name', params, { qs: { ... } })}>`. `href` form requires explicit `method` for non-GET; `route` form derives method.
- Use `<Link prefetch>` on likely next-page links (primary nav, "next" pagination) to warm cache on hover.
- For fire-and-forget destructive actions (logout, simple delete), use `<Link route="..." routeParams={{...}} as="button">`. With `href` + `urlFor` (qs needed), pass `method` explicitly.
- Submit forms with `<Form route="..." routeParams={{...}}>` from `@adonisjs/inertia/react`. Render-prop API: `errors`, `processing`, `wasSuccessful`, `recentlySuccessful`, `progress`, `defaults`, `isDirty`, `reset`, `submit`, `clearErrors`, `resetAndClearErrors`. Method derives from route — never pass `method` or `action`.
- Disable submit while pending: `<button type="submit" disabled={processing}>`.
- For create forms that empty after success: `resetOnSuccess`. Add `setDefaultsOnSuccess` when next submits should treat latest as new defaults. `resetOnError` clears on failed submit.
- Validation errors propagate from server flash through the middleware to `errors`. Render `errors.<field>` next to each input. Never duplicate Vine validators on the page.
- Render flash (`flash.success`, `flash.error`) inside the layout. Pages do not render flash banners.
- Define layouts under `inertia/layouts/<name>.tsx`. Attach with `Page.layout = (page) => <DefaultLayout>{page}</DefaultLayout>` after the default export. Layout state persists across navigations sharing it.
- Layouts consume `children` and render shared chrome around `{children}`.
- One layout = one purpose. Marketing / auth / dashboard get separate files; do not branch one file on shared-prop state.
- Components are files. Every component in its own file under `inertia/components/<name>.tsx`. No inline subcomponents inside page files.
- For per-branch content (empty state, mode-driven variant, role-driven section), keep the conditional in the page; place each branch's *content* in a dedicated component.
- Extract repeated JSX to a component on first repetition. Two copies is the trigger.
- For `inertia.defer(...)` props, expect `undefined` on first render. Render a skeleton for the `undefined` branch.
- Encode filter / sort / pagination state in the URL query string via `urlFor('route', params, { qs: { ... } })`. Controller reads `request.input(...)`. Do not mirror into `useState`.
- Author every page, layout, component, and hook SSR-safe. Never reference `window`, `document`, `localStorage`, `navigator`, `IntersectionObserver`, or other browser-only APIs at render scope or module top. Read inside `useEffect` only. Lazy-import client-only modules with `React.lazy(() => import(...))` + `<Suspense>`.
- Place shared types in `inertia/types.ts`; components under `inertia/components/`; hooks under `inertia/hooks/`; helpers under `inertia/utils/`. Create directories on first need.
- Validate request bodies on the controller via `await request.validateUsing(<validator>)`. Never duplicate on the page.
- Cross the backend ↔ frontend boundary with Inertia props. Globally shared values (currencies, role keys, feature flags) → `share()` method in `InertiaMiddleware`. Page-scoped values → controller `inertia.render(...)` props via transformer. Types arrive via augmented `SharedProps` and `@generated/data`. UI-only tokens (Tailwind, animation timings) stay in `inertia/`.

## Valid Alternatives

- Use `<Link href={urlFor('route', params, { qs: { ... } })} method="...">` when the URL needs query parameters (the `route` prop does not accept `qs`).
- Use `router.visit(...)` / `router.reload({ only: [...] })` for event-driven navigation that does not fit `<Link>`.
- Use `<Link prefetch>` on high-traffic next-page links.
- Use `usePoll(...)` when a page auto-refreshes a slice on an interval (live dashboard, queue status).
- Use `<WhenVisible>` for infinite-scroll pagination.
- Use `useForm({...})` from `@inertiajs/react` only when `<Form>`'s render-prop slot cannot carry the flow — programmatic submit outside the form element, multi-stage upload pipelines, per-field cancel / retry queues. File uploads with a basic progress bar do not qualify (`<Form>` exposes `progress` directly).

## Avoid By Default

- Do not import `Link` / `Form` from `@inertiajs/react` — `@adonisjs/inertia/react`.
- Do not author plain `<a href="/path">` for internal navigation — `<Link route="...">`.
- Do not pass `method` with `<Link route="...">` or `<Form route="...">` — method derives from the route.
- Do not hardcode URLs (`href="/posts/123/edit"`) — `urlFor('posts.edit', { id })` from `~/client`.
- Do not redeclare page-prop shapes inline — `Data.<Resource>` from `@generated/data`.
- Do not redeclare the `{ data, metadata }` paginator shape per page — `Paginated<T>` from `~/types`.
- Do not type page props without `InertiaProps<...>` — wraps shared props (auth, flash, errors).
- Do not pass an inline generic to `usePage<{...}>()` — augment `SharedProps` once with `InferSharedProps<InertiaMiddleware>`.
- Do not redeclare the shared-prop shape in component files — augmented `SharedProps` from `@adonisjs/inertia/types` is the source of truth.
- Do not call `useForm({...})` for ordinary forms — `<Form route="...">` with render-prop API.
- Do not use `useEffect` + `fetch` / `axios` to load page data — `inertia.render(...)` props.
- Do not install `react-router`, `@tanstack/react-router`, or any client router — Inertia handles routing.
- Do not introduce `redux`, `zustand`, `jotai`, `recoil`, or any global store for server-derived data — controller props are the source of truth. `useState` / `useReducer` reserved for ephemeral UI state.
- Do not mirror server-derived data into `useState` — read directly; refresh via `router.reload({ only: ['key'] })`.
- Do not encode filter / sort / pagination state in `useState` — URL query string.
- Do not duplicate Vine validators on the page — read `errors` from the slot or shared props.
- Do not render flash inside page components — render once in the layout.
- Do not branch one layout on shared-prop state — one layout file per purpose.
- Do not define subcomponents inline inside a page file — extract to `inertia/components/<name>.tsx`.
- Do not inline branch content in the page — extract each branch's content to a component.
- Do not repeat JSX blocks across pages — shared component on first repetition.
- Do not call `Intl.*` / `toLocaleString` / `toLocaleDateString` on a page — backend transformer ships `{ raw, formatted }`; page reads `value.formatted`.
- Do not read flash via `usePage` inside a page component — `InertiaProps` slot already carries flash.

## Invalid Patterns

- Do not author raw `<form onSubmit={...}>` that calls `fetch(...)` against an Inertia route — bypasses Inertia handling, breaks back/forward, skips flash / error wiring.
- Do not access browser-only APIs at render scope or module top — breaks SSR. `useEffect` only.
- Do not assume a deferred prop is populated on first render — guard with `if (!users) return <Skeleton />`.
- Do not pass `method` or `action` to `<Form>` — derived from the route; wrapper omits them.
- Do not return JSON or a Lucid model from an Inertia controller action — `inertia.render(...)`.
- Do not edit `@generated/*` files by hand — harness regenerates.
- Do not use `InferPageProps` from `@adonisjs/inertia/types` — unsupported in AdonisJS v7. `InertiaProps<{...}>` from `~/types` + `Data.*` from `@generated/data`.
- Do not bridge the backend ↔ frontend boundary at module-load time. No backend imports (`#values/*`, `#models/*`, `#enums/*`, `app/*`, `#config/*`) inside `inertia/`. No backend-module aliases in `inertia/tsconfig.json`. No mirrored backend types in `inertia/types.ts` for runtime-shared values. The boundary crosses at request time via Inertia props.

## Recipes

### Generate a page

```bash
node ace make:page posts/index
# CREATE: inertia/pages/posts/index.tsx
```

### Augment `SharedProps` so shared keys are typed everywhere

Use the `share()` method in `InertiaMiddleware` for values needed on every page (auth user, flash, current tenant, lookup catalogs). Use controller `inertia.render(...)` props for page-scoped data. Both flow through transformers when the source is a model.

```ts title="app/middleware/inertia_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { InferSharedProps } from '@adonisjs/inertia/types'
import UserTransformer from '#transformers/user_transformer'

export default class InertiaMiddleware {
  share(ctx: HttpContext) {
    const { session, auth } = ctx as Partial<HttpContext>
    return {
      flash: ctx.inertia.always({
        success: session?.flashMessages.get('success'),
        error: session?.flashMessages.get('error'),
      }),
      user: ctx.inertia.always(
        auth?.user ? UserTransformer.transform(auth.user) : undefined
      ),
    }
  }
}

declare module '@adonisjs/inertia/types' {
  interface SharedProps extends InferSharedProps<InertiaMiddleware> {}
}
```

### Define `Paginated<T>` once in `inertia/types.ts`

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

### Render a page from a controller and consume typed props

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
import { urlFor } from '~/client'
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

### Attach a persistent layout to a page

```tsx title="inertia/layouts/default.tsx"
import { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'

export default function DefaultLayout({ children }: { children: ReactNode }) {
  const { flash } = usePage().props

  return (
    <div>
      <header>{/* shared chrome */}</header>
      {flash.success && <div role="status">{flash.success}</div>}
      {flash.error && <div role="alert">{flash.error}</div>}
      <main>{children}</main>
    </div>
  )
}
```

```tsx title="inertia/pages/posts/index.tsx"
import DefaultLayout from '~/layouts/default'
import { ReactNode } from 'react'
// ...page component above

PostsIndex.layout = (page: ReactNode) => <DefaultLayout>{page}</DefaultLayout>
```

### Submit a create form

```tsx title="inertia/pages/posts/create.tsx"
import { Form } from '@adonisjs/inertia/react'

export default function PostsCreate() {
  return (
    <Form route="posts.store" resetOnSuccess setDefaultsOnSuccess>
      {({ errors, processing, wasSuccessful }) => (
        <>
          <label htmlFor="title">Title</label>
          <input id="title" name="title" type="text" />
          {errors.title && <div role="alert">{errors.title}</div>}

          <label htmlFor="body">Body</label>
          <textarea id="body" name="body" />
          {errors.body && <div role="alert">{errors.body}</div>}

          <button type="submit" disabled={processing}>
            {processing ? 'Saving…' : 'Create post'}
          </button>

          {wasSuccessful && <p role="status">Saved.</p>}
        </>
      )}
    </Form>
  )
}
```

### Scope errors with `errorBag` when a page renders multiple forms

Without `errorBag`, every `<Form>` reads from the same `errors` object — failures bleed across forms.

```tsx title="inertia/pages/posts/show.tsx"
import CommentForm from '~/components/comment_form'
import ReportForm from '~/components/report_form'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  post: {
    id: number
  }
}>

export default function PostsShow({ post }: PageProps) {
  return (
    <>
      <CommentForm id={post.id} />
      <ReportForm id={post.id} />
    </>
  )
}
```

```tsx title="inertia/components/comment_form.tsx"
import { Form } from '@adonisjs/inertia/react'

type Props = { id: number }

export default function CommentForm({ id }: Props) {
  return (
    <Form route="posts.comments.store" routeParams={{ id }} errorBag="newComment">
      {({ errors, processing }) => (
        <>
          <textarea name="body" />
          {errors.newComment?.body && <div role="alert">{errors.newComment.body}</div>}
          <button type="submit" disabled={processing}>
            Comment
          </button>
        </>
      )}
    </Form>
  )
}
```

```tsx title="inertia/components/report_form.tsx"
import { Form } from '@adonisjs/inertia/react'

type Props = { id: number }

export default function ReportForm({ id }: Props) {
  return (
    <Form route="posts.reports.store" routeParams={{ id }} errorBag="report">
      {({ errors, processing }) => (
        <>
          <textarea name="reason" />
          {errors.report?.reason && <div role="alert">{errors.report.reason}</div>}
          <button type="submit" disabled={processing}>
            Report
          </button>
        </>
      )}
    </Form>
  )
}
```

### Reload an optional prop on demand

```tsx title="inertia/pages/users/index.tsx"
import { router } from '@inertiajs/react'
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  users?: Data.User[]
}>

export default function UsersIndex({ users }: PageProps) {
  return (
    <>
      <button onClick={() => router.reload({ only: ['users'] })}>
        Load users
      </button>
      {users === undefined ? (
        <p>Click "Load users" to fetch the list.</p>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user.id}>{user.fullName}</li>
          ))}
        </ul>
      )}
    </>
  )
}
```

### Destructive POST / DELETE via `<Link>`

```tsx title="inertia/components/logout_button.tsx"
import { Link } from '@adonisjs/inertia/react'

export default function LogoutButton() {
  return (
    <Link route="auth.logout" as="button">
      Log out
    </Link>
  )
}
```

For query strings, fall back to `href` + explicit `method`:

```tsx
import { Link } from '@adonisjs/inertia/react'
import { urlFor } from '~/client'

;<Link
  href={urlFor('posts.destroy', { id: post.id }, { qs: { redirect: 'list' } })}
  method="delete"
  as="button"
>
  Delete
</Link>
```

### Filters / pagination encoded in the URL

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { Data } from '@generated/data'
import { urlFor } from '~/client'
import { InertiaProps, Paginated } from '~/types'

type PageProps = InertiaProps<{
  posts: Paginated<Data.Post>
}>

export default function PostsIndex({ posts }: PageProps) {
  const { data, metadata } = posts

  return (
    <>
      <ul>
        {data.map((post) => (
          <li key={post.id}>
            <Link route="posts.show" routeParams={{ id: post.id }}>
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
      {metadata.currentPage < metadata.lastPage && (
        <Link
          href={urlFor('posts.index', {}, { qs: { page: metadata.currentPage + 1 } })}
        >
          Next
        </Link>
      )}
    </>
  )
}
```

### Refresh a slice with `router.reload`

```tsx
import { router } from '@inertiajs/react'

function refreshNotifications() {
  router.reload({ only: ['notifications'] })
}
```

### Live-refresh with `usePoll`

Throttles in inactive tabs (override with `keepAlive: true`); cleans up on unmount.

```tsx title="inertia/pages/dashboard.tsx"
import { usePoll } from '@inertiajs/react'
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  stats: Data.DashboardStats
}>

export default function Dashboard({ stats }: PageProps) {
  usePoll(5000, { only: ['stats'] }, { keepAlive: true })

  return (
    <section>
      <h1>Active users: {stats.activeUsers}</h1>
    </section>
  )
}
```

### Infinite scroll with `<WhenVisible>`

Controller-side: `inertia.merge(...)` or `inertia.defer(...).merge()`.

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { WhenVisible } from '@inertiajs/react'
import { Data } from '@generated/data'
import { InertiaProps, Paginated } from '~/types'

type PageProps = InertiaProps<{
  posts: Paginated<Data.Post>
}>

export default function PostsIndex({ posts }: PageProps) {
  const { data, metadata } = posts

  return (
    <>
      {data.map((post) => (
        <article key={post.id}>
          <Link route="posts.show" routeParams={{ id: post.id }}>
            {post.title}
          </Link>
        </article>
      ))}
      {metadata.currentPage < metadata.lastPage && (
        <WhenVisible
          data="posts"
          params={{ page: metadata.currentPage + 1 }}
          fallback={<div>Loading…</div>}
        />
      )}
    </>
  )
}
```

### Deferred prop with skeleton fallback

```tsx title="inertia/pages/dashboard.tsx"
import { Data } from '@generated/data'
import { InertiaProps } from '~/types'

type PageProps = InertiaProps<{
  metrics?: Data.DashboardMetrics
}>

export default function Dashboard({ metrics }: PageProps) {
  if (!metrics) {
    return (
      <section aria-busy>
        <div className="skeleton" />
        <div className="skeleton" />
      </section>
    )
  }

  return (
    <section>
      <h2>Signups: {metrics.signups}</h2>
      <h2>Revenue: {metrics.revenue}</h2>
    </section>
  )
}
```

### File upload with progress

```tsx title="inertia/pages/uploads/create.tsx"
import { Form } from '@adonisjs/inertia/react'

export default function UploadsCreate() {
  return (
    <Form route="uploads.store" resetOnSuccess>
      {({ errors, processing, progress }) => (
        <>
          <label htmlFor="label">Label</label>
          <input id="label" name="label" type="text" />
          {errors.label && <div role="alert">{errors.label}</div>}

          <label htmlFor="file">File</label>
          <input id="file" name="file" type="file" />
          {errors.file && <div role="alert">{errors.file}</div>}

          {progress && (
            <progress value={progress.percentage} max={100}>
              {progress.percentage}%
            </progress>
          )}

          <button type="submit" disabled={processing}>
            {processing ? 'Uploading…' : 'Upload'}
          </button>
        </>
      )}
    </Form>
  )
}
```

### SSR-safe access to a browser-only API

```tsx title="inertia/hooks/use_persisted_pref.ts"
import { useEffect, useState } from 'react'

export function usePersistedPref(key: string, initial: string) {
  const [value, setValue] = useState(initial)

  useEffect(() => {
    const stored = window.localStorage.getItem(key)
    if (stored !== null) setValue(stored)
  }, [key])

  useEffect(() => {
    window.localStorage.setItem(key, value)
  }, [key, value])

  return [value, setValue] as const
}
```

For modules whose top-level touches the browser (e.g., charting library reading `window` on import), lazy-load on the client only.

```tsx
import { lazy, Suspense } from 'react'

const ClientOnlyChart = lazy(() => import('~/components/big_chart'))

export function ChartCard() {
  return (
    <Suspense fallback={<div>Loading chart…</div>}>
      <ClientOnlyChart />
    </Suspense>
  )
}
```

### Reading shared props inside a non-page component

```tsx title="inertia/components/user_chip.tsx"
import { usePage } from '@inertiajs/react'

export default function UserChip() {
  const { user } = usePage().props
  if (!user) return null
  return <span>{user.fullName}</span>
}
```
