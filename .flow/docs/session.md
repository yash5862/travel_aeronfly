# Session

## Contents

Read when storing request-to-request state, flashing messages, or redirecting through session-backed flows.

- Reading and writing session values
- Flashing success and error messages after redirects
- Reading flash messages in Edge and Inertia layouts
- Preserving form input after failed submissions
- Using intended URLs and session regeneration

## Recommended Defaults

- Use sessions mainly in Hypermedia and Inertia apps for auth state, flash messages, intended redirects, and small request-to-request state.
- Destructure `session` from `HttpContext` in controllers and middleware.
- Store small values with `session.put(key, value)`.
- Read values with `session.get(key, defaultValue?)`.
- Check existence with `session.has(key)`.
- Remove values with `session.forget(key)`.
- Use `session.pull(key, defaultValue?)` when a value should be read once and removed.
- Use `session.clear()` when a flow must remove every session value, such as logout cleanup.
- Flash success messages with `session.flash('success', message)`.
- Flash recoverable errors with `session.flash('error', message)`.
- Flash before redirecting. Flash data is meant for the next request.
- After successful writes, flash `success` then redirect to a named route.
- After recoverable form errors, flash `error` then redirect back.
- In Edge layouts, read flashed messages via the global `flashMessages` helper.
- In Inertia middleware, share `session.flashMessages.get('success')` and `session.flashMessages.get('error')` so layouts can render them once.
- Use `session.flashAll()`, `session.flashOnly([...])`, or `session.flashExcept([...])` only when manually preserving submitted form data after a non-validation failure.
- Let `request.validateUsing(...)` handle validation failures. Validation errors and old input are flashed automatically.
- Use `old('field')` in Edge templates to repopulate flashed form input.
- Use `response.redirect().toIntended(fallback)` for post-login flows that should return the user to a previously stored URL.
- Call `session.regenerate()` only when implementing custom authentication. Official Auth handles session regeneration.
- Keep cookie sessions small. Use Redis or another server-side store when session data can exceed cookie limits or must work across multiple servers.

## Valid Alternatives

- Use `session.increment(key, amount?)` and `session.decrement(key, amount?)` for numeric counters stored in the session.
- Use `session.reflash()`, `session.reflashOnly([...])`, or `session.reflashExcept([...])` when an intermediate redirect must preserve existing flash data for one more request.
- Use `session.setIntendedUrl(url)`, `session.getIntendedUrl()`, `session.pullIntendedUrl()`, or `session.clearIntendedUrl()` when a flow needs direct control over the intended URL.

## Avoid By Default

- Do not store large objects in cookie sessions — store IDs or switch to a server-side session store.
- Do not use custom flash keys for ordinary notifications — `success` for success messages, `error` for errors.
- Do not read flash messages with `session.get(...)` — use `flashMessages` in Edge or `session.flashMessages.get(...)` in Inertia middleware.
- Do not manually flash validation errors or old input around `request.validateUsing(...)` — validation failure does it.
- Do not keep flash rendering inside individual Inertia pages — share flash in middleware and render once in the layout.
- Do not call `session.regenerate()` after official Auth login — Auth handles it.
- Do not implement a custom session store unless a built-in driver cannot support the deployment.

## Invalid Patterns

- Do not call `session.set(...)` — use `session.put(...)`.
- Do not call `session.remove(...)` or `session.delete(...)` — use `session.forget(...)`.
- Do not call `session.flashMessage(...)` or `session.withFlash(...)` — use `session.flash(key, value)`.
- Do not flash errors under `danger`, `failure`, or `message` for standard layouts — use `session.flash('error', message)`.
- Do not flash successes under `status` or `message` for standard layouts — use `session.flash('success', message)`.
- Do not read `flashMessages.success` or `flashMessages.error` as properties — use `flashMessages.get('success')` / `flashMessages.get('error')`.
- Do not redirect with `response.redirect().toIntendedRoute(...)` — use `response.redirect().toIntended(fallback)`.

## Recipes

### Configure the session driver

```dotenv title=".env"
SESSION_DRIVER=cookie
```

Use Redis or another server-side driver when session data is larger than small cookie-safe values or the app runs on multiple servers.

### Store and read a session value

```ts title="app/controllers/carts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class CartsController {
  async store({ session, response }: HttpContext) {
    const items = session.get('cart', [])

    session.put('cart', [
      ...items,
      {
        productId: 1,
        quantity: 1,
      },
    ])

    return response.redirect().toRoute('cart.show')
  }
}
```

### Pull a one-time session value

```ts title="app/controllers/checkouts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class CheckoutsController {
  async store({ session, response }: HttpContext) {
    const cart = session.pull('cart', [])

    // Process cart items.

    session.flash('success', 'Checkout complete')
    return response.redirect().toRoute('orders.index')
  }
}
```

### Flash success after a write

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
import Comment from '#models/comment'
import { createCommentValidator } from '#validators/comment'

export default class CommentsController {
  async store({ request, response, session, params }: HttpContext) {
    const payload = await request.validateUsing(createCommentValidator)
    const exists = await Comment.query()
      .where('postId', params.postId)
      .where('email', payload.email)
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

### Render flash messages in an Edge layout

```edge title="resources/views/layouts/main.edge"
@if(flashMessages.has('success'))
  <div class="alert alert-success">
    {{ flashMessages.get('success') }}
  </div>
@end

@if(flashMessages.has('error'))
  <div class="alert alert-error">
    {{ flashMessages.get('error') }}
  </div>
@end
```

### Share flash messages with Inertia

```ts title="app/middleware/inertia_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware'

export default class InertiaMiddleware extends BaseInertiaMiddleware {
  async share(ctx: HttpContext) {
    return {
      flash: ctx.inertia.always({
        success: ctx.session.flashMessages.get('success'),
        error: ctx.session.flashMessages.get('error'),
      }),
    }
  }
}
```

### Preserve form input after a non-validation failure

Validation failures from `request.validateUsing(...)` already flash errors and old input.

```ts title="app/controllers/posts_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class PostsController {
  async store({ session, response }: HttpContext) {
    session.flashAll()
    session.flash('error', 'Unable to publish post right now')

    return response.redirect().back()
  }
}
```

```edge title="resources/views/posts/create.edge"
<input type="text" name="title" value="{{ old('title') }}" />
```

### Preserve existing flash through an intermediate redirect

```ts title="app/middleware/subscription_middleware.ts"
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class SubscriptionMiddleware {
  async handle({ auth, session, response }: HttpContext, next: NextFn) {
    const user = auth.getUserOrFail()

    if (!user.hasActiveSubscription) {
      session.reflash()
      session.flash('error', 'Please subscribe to continue')
      return response.redirect().toRoute('billing.show')
    }

    await next()
  }
}
```

### Store and use an intended URL

```ts title="app/controllers/sessions_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionsController {
  async create({ request, session, view }: HttpContext) {
    const intended = request.input('intended')
    if (intended) {
      session.setIntendedUrl(intended)
    }

    return view.render('pages/auth/login')
  }

  async store({ response }: HttpContext) {
    // Verify credentials and log in the user.

    return response.redirect().toIntended('/dashboard')
  }
}
```
