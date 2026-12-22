# Response: Inertia React

## Contents

Read when an action renders an Inertia React page, redirects after a write, or uses response-level HTTP features.

- Rendering pages and shaping top-level props
- Choosing how data loads across full and partial visits
- Handling recoverable vs exception-driven errors
- Setting headers and cookies
- Streaming files or extending the response class

## Recommended Defaults

- Destructure `inertia`, `response`, and `session` from `HttpContext`.
- Use `inertia.render('page/path', { props })` for page-rendering actions. Define props inline.
- Pass HTML-shell metadata as the third argument: `inertia.render('page/path', props, { title, description })`. The root template reads these as Edge view props (`{{ title }}`); they are not available as page props in the React component.
- For routes that render a static or prop-less page without controller logic, declare on the route via `router.on('/path').renderInertia('page', props?)`. The page name is type-checked.
- Use `inertia.optional(async () => ...)` for props the page does not need on first paint. The factory only runs on partial-reload requests for that key.
- Use `inertia.always(value | async fn)` for props that must survive every partial reload (auth, flash, cross-cutting state).
- Use `inertia.defer(async () => ...)` for slow props that should not block first paint. Pair with a skeleton fallback on the page.
- Group deferred props with `inertia.defer(fn, 'group-name')` so multiple keys arrive in one follow-up request.
- Use `inertia.defer(fn).merge()` (or `.deepMerge()`) to append the deferred result. Use eager `inertia.merge(value)` when the value is already in hand at render time (e.g., infinite-scroll appends).
- Use `inertia.location(url)` for redirects to destinations outside the app (cross-origin URLs, OAuth providers, payment processors). For in-app navigation, `response.redirect(...)`.
- Call `inertia.clearHistory()` before rendering or redirecting when the next page must not be reachable via the back button (post-logout, post-account-delete, post-password-change).
- Call `inertia.encryptHistory()` before rendering pages whose props contain sensitive data in browser history (account settings, billing, secrets). For app-wide encryption, set `encryptHistory: true` in `config/inertia.ts`.
- Do not set the response status manually after a PUT, PATCH, or DELETE redirect — the framework auto-upgrades to 303.
- Read `.adonisjs/server/pages.d.ts` to confirm the page name and prop interface.
- Wrap rich types (models, classes) with a transformer at the top level only.
- Pass plain objects directly when no transformer-backed serialization is needed.
- After a successful form submission, `session.flash('success', message)` then `response.redirect().toRoute(name, params)`.
- For recoverable form errors, `session.flash('error', message)` then `response.redirect().back()`. The page reads flashed values through Inertia shared state.
- For unrecoverable errors (auth, ownership, domain rules), throw a self-handled exception. Its `handle(error, ctx)` flashes the error and redirects back.
- Use `response.status(<code>)` only when a non-default status must accompany a render or redirect.
- Set headers via `response.header(name, value)`.
- Use `response.append(name, value)` only for multi-value headers (`Set-Cookie`, `Vary`, `Link`).
- Set non-sensitive cookies that resist tampering via `response.cookie(name, value, options?)` (signed).
- Set sensitive cookies via `response.encryptedCookie(name, value, options?)` (encrypted with `app.appKey`).
- Use `response.plainCookie(name, value, options?)` only for non-sensitive values never read back server-side.
- Cookie option defaults come from `http.cookie` in `config/app.ts`. Override per call via the third argument.
- Serve on-disk files via `response.download(absolutePath)`. Use `response.attachment(absolutePath, filename)` when the user-facing filename should differ.
- Stream non-file `Readable` sources via `response.stream(readable)`.
- Register cleanup via `response.onFinish(cb)` **before** `response.download(...)` or `response.stream(...)`.
- Add reusable response helpers via `HttpResponse.macro(name, fn)`. Register in a provider or preload file.
- Augment the `HttpResponse` interface in `types/*.d.ts` or alongside the macro registration.

## Valid Alternatives

- Use `response.safeHeader(name, value)` for default-or-fallback headers that should not overwrite earlier values.
- Use `response.removeHeader(name)` to strip a header set earlier.
- Use `response.redirect().toIntended(fallback)` in post-login flows where an intended URL was previously stored.
- Use `response.redirect().withQs(value?)` to opt in to or out of query-string forwarding per redirect.
- Use `response.redirect().back(fallback)` to honor `Referer`. With `@adonisjs/session`, `redirect.previousUrl` overrides the Referer.

## Avoid By Default

- Do not use `response.json(...)` for ordinary Inertia page responses — `inertia.render(...)`.
- Do not use `serialize(...)` for ordinary Inertia page responses — JSON API only.
- Do not use `response.send(...)` — `inertia.render(...)` or `response.redirect()`.
- Do not use success-status shorthand methods (`response.ok`, `response.created`, `response.accepted`, `response.noContent`) — `response.status(<code>)` paired with the recommended response form.
- Do not use error-status shorthand methods (`response.forbidden`, `response.unauthorized`, `response.notFound`, `response.badRequest`, `response.unprocessableEntity`, `response.conflict`, `response.tooManyRequests`) — flash + redirect back, or throw a self-handled exception.
- Do not throw `new Exception(message, { status, code })` ad hoc — author a self-handled exception class.
- Do not declare module-level pre-constructed exception constants — instantiate at the throw site.
- Do not call `response.abort(...)` — throw a self-handled exception.
- Do not register response macros inline inside a controller — provider or preload file.
- Do not call `response.redirect(...)` for cross-origin destinations — `inertia.location(url)`. Cross-origin redirects are not followed by Inertia's `fetch`.
- Do not call `response.status(303)` after `response.redirect(...)` from a PUT, PATCH, or DELETE — auto-upgraded.
- Do not pass HTML-shell metadata as a top-level page prop — third-arg `viewProps` on `inertia.render(...)`.

## Invalid Patterns

- Do not pass model instances or other rich objects directly as Inertia page props — wrap with a transformer at the top level.
- Do not apply transformers to nested values inside a larger prop object — transform the top-level value.
- Do not define page prop shapes by guessing — read `.adonisjs/server/pages.d.ts`.
- Do not strip `inertia.always(...)` from cross-cutting shared state — partial reloads will silently drop the value.
- Do not compute slow data inline in `inertia.render(...)` props when the page can render its first paint without it — `inertia.defer(...)`.

## Recipes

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

### Render a prop-less page from the route definition

```ts title="start/routes.ts"
import router from '@adonisjs/core/services/router'

router.on('/about').renderInertia('marketing/about')
router.on('/pricing').renderInertia('marketing/pricing', {
  plans: ['starter', 'pro', 'enterprise'],
})
```

### Mark a prop optional so it loads on demand

The page receives `undefined` until a partial reload requests the key.

```ts title="app/controllers/users_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import UserTransformer from '#transformers/user_transformer'

export default class UsersController {
  async index({ inertia }: HttpContext) {
    return inertia.render('users/index', {
      users: inertia.optional(async () => {
        const rows = await User.query().orderBy('created_at', 'desc')
        return UserTransformer.transform(rows)
      }),
    })
  }
}
```

### Mark a prop always-resolve so it survives partial reloads

```ts title="app/middleware/inertia_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware'
import UserTransformer from '#transformers/user_transformer'

export default class InertiaMiddleware extends BaseInertiaMiddleware {
  async share(ctx: HttpContext) {
    const { auth, session } = ctx as Partial<HttpContext>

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
```

### Defer a slow prop and group it with siblings

The page renders immediately; Inertia issues a follow-up request for the deferred keys. A group name coalesces multiple keys into one request.

```ts title="app/controllers/dashboard_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class DashboardController {
  async index({ inertia }: HttpContext) {
    return inertia.render('dashboard/index', {
      metrics: inertia.defer(async () => computeMetrics(), 'dashboard'),
      newSignups: inertia.defer(async () => getNewSignups(), 'dashboard'),
    })
  }
}
```

### Append to existing prop data via merge

Eager `inertia.merge(value)` appends to the existing client-side value at first paint (infinite-scroll append, notification feed). Pair `.merge()` with `inertia.defer(...)` when the merge value is slow to compute.

```ts title="app/controllers/notifications_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import NotificationTransformer from '#transformers/notification_transformer'

export default class NotificationsController {
  async index({ inertia, auth, request }: HttpContext) {
    const user = auth.getUserOrFail()
    const page = request.input('page', 1)
    const rows = await user.related('notifications').query().paginate(page, 20)

    return inertia.render('notifications/index', {
      notifications: inertia.merge(NotificationTransformer.paginate(rows.all(), rows.getMeta())),
    })
  }
}
```

### Encrypt browser history for a sensitive page

Per-route opt-in. For app-wide encryption, set `encryptHistory: true` in `config/inertia.ts`.

```ts title="app/controllers/account_settings_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'

export default class AccountSettingsController {
  async show({ auth, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    inertia.encryptHistory()
    return inertia.render('account/settings', {
      user: UserTransformer.transform(user),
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

### Flash a recoverable error and redirect back

```ts title="app/controllers/comments_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { createCommentValidator } from '#validators/comment'
import Comment from '#models/comment'

export default class CommentsController {
  async store({ request, response, session, params }: HttpContext) {
    const payload = await request.validateUsing(createCommentValidator)

    const exists = await Comment.query()
      .where('postId', params.postId)
      .where('userId', payload.userId)
      .first()
    if (exists) {
      session.flash('error', 'You have already commented on this post')
      return response.redirect().back()
    }

    await Comment.create(payload)
    session.flash('success', 'Comment posted')
    return response.redirect().back()
  }
}
```

### Throw a self-handled exception

```ts title="app/exceptions/forbidden_exception.ts"
import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

export default class ForbiddenException extends Exception {
  static status = 403
  static code = 'E_FORBIDDEN'

  constructor(message = 'You are not allowed to perform this action') {
    super(message)
  }

  async handle(_error: this, ctx: HttpContext) {
    ctx.session.flash('error', this.message)
    return ctx.response.redirect().back()
  }
}
```

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import ForbiddenException from '#exceptions/forbidden_exception'

export default class PostsController {
  async destroy({ auth, params, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const post = await Post.findOrFail(params.id)

    if (post.userId !== user.id) {
      throw new ForbiddenException('You can only delete your own posts')
    }

    await post.delete()
    session.flash('success', 'Post deleted')
    return response.redirect().toRoute('posts.index')
  }
}
```

### Redirect to a named route with custom query strings

```ts title="app/controllers/search_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class SearchController {
  async filter({ response }: HttpContext) {
    return response
      .redirect()
      .withQs({ category: 'electronics' })
      .toRoute('products.index')
  }
}
```

### Set a custom response header

```ts title="app/controllers/exports_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class ExportsController {
  async index({ response, inertia }: HttpContext) {
    response.header('Cache-Control', 'private, max-age=60')
    return inertia.render('exports/index', { title: 'Exports' })
  }
}
```

### Set a signed cookie

```ts title="app/controllers/preferences_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { updatePreferencesValidator } from '#validators/preferences'

export default class PreferencesController {
  async update({ request, response }: HttpContext) {
    const { locale } = await request.validateUsing(updatePreferencesValidator)

    response.cookie('preferred_locale', locale, { maxAge: '30d' })
    return response.redirect().back()
  }
}
```

### Set an encrypted cookie

```ts title="app/controllers/sessions_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { loginValidator } from '#validators/session'

export default class SessionsController {
  async store({ auth, request, response }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const user = await User.verifyCredentials(email, password)
    await auth.use('web').login(user)

    response.encryptedCookie('remember_session', { rememberedAt: Date.now() }, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: '30d',
    })

    return response.redirect().toIntended('/dashboard')
  }
}
```

### Stream a download with on-finish cleanup

```ts title="app/controllers/exports_controller.ts"
import { unlink } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'

export default class ExportsController {
  async download({ params, response }: HttpContext) {
    const filePath = app.makePath(`tmp/exports/${params.id}.zip`)

    response.onFinish(async () => {
      await unlink(filePath)
    })

    response.download(filePath)
  }
}
```

### Force a custom user-facing filename

```ts title="app/controllers/reports_controller.ts"
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'

export default class ReportsController {
  async export({ params, response }: HttpContext) {
    const filePath = app.makePath(`storage/reports/${params.id}.xlsx`)
    response.attachment(filePath, `monthly-report-${params.month}.xlsx`)
  }
}
```

### Stream a non-file Readable

```ts title="app/controllers/exports_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import { buildCsvStream } from '#services/csv_export'

export default class ExportsController {
  async users({ response }: HttpContext) {
    const stream = buildCsvStream()

    response.header('Content-Type', 'text/csv')
    response.stream(stream)
  }
}
```

### Extend the response with a macro in a provider

```ts title="providers/app_provider.ts"
import { HttpResponse } from '@adonisjs/core/http'

declare module '@adonisjs/core/http' {
  interface HttpResponse {
    cached<T>(body: T, ttlSeconds: number): T
  }
}

export default class AppProvider {
  async boot() {
    HttpResponse.macro('cached', function (this: HttpResponse, body, ttlSeconds) {
      this.header('Cache-Control', `public, max-age=${ttlSeconds}`)
      return body
    })
  }
}
```

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async index({ response, inertia }: HttpContext) {
    return response.cached(
      inertia.render('posts/index', { title: 'Posts' }),
      3600
    )
  }
}
```
