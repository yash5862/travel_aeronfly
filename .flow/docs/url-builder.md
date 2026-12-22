# URL Builder

## Contents

Read when code needs to generate an internal app URL from a named route.

- Generating route-name URLs in backend code
- Passing route params and query strings
- Building links in Edge templates
- Creating and verifying signed URLs
- Choosing URL generation vs redirects vs frontend navigation helpers

## Recommended Defaults

- Generate internal app URLs from named routes. Do not hardcode paths that already have route names.
- Import `urlFor` from `@adonisjs/core/services/url_builder` in backend code outside templates and redirect chains.
- Use object params (`{ id: post.id }`) by default so generated URLs stay readable when routes have multiple params.
- Pass an empty params array (`[]`) when a route has no params and the call needs the third options argument.
- Add query strings via the third options argument: `{ qs: { ... } }`.
- Use Edge's `urlFor(...)` helper for links inside Edge templates.
- Use the Hypermedia starter kit's `@link` component when building ordinary route links in Hypermedia views.
- Redirect to internal named routes via `response.redirect().toRoute(name, params, options?)`. Do not build a URL string first.
- In Inertia React and Vue pages, use the Adonis Inertia `Link` / `Form` route props for ordinary navigation and form submission. Use frontend `urlFor(...)` only when a URL string is required, such as query-string links.
- Generate signed URLs only in backend code with `signedUrlFor(...)`.
- Add `prefixUrl` when a signed URL leaves the app boundary, such as email, SMS, or external notifications.
- Set `expiresIn` on signed URLs that should stop working after a time window.
- Verify signed URLs in the target route with `request.hasValidSignature()` before trusting query-string data carried by the URL.
- Run `node ace list:routes` when a route name or param name is unclear.

## Valid Alternatives

- Use array params (`[post.id]`) when a short route has a single obvious param.
- Use frontend `urlFor(...)` from `~/client` inside Inertia pages when an element needs an `href` string instead of `route` / `routeParams`.

## Avoid By Default

- Do not hardcode internal links (`'/posts/' + id`) — use `urlFor('posts.show', { id })`.
- Do not use array params for multi-param routes unless positional order is clearer than names — object params avoid silent swaps.
- Do not build a URL with `urlFor(...)` just to redirect to an internal route — `response.redirect().toRoute(...)`.
- Do not use frontend `urlFor(...)` for ordinary Inertia navigation when `<Link route="...">` or `<Form route="...">` fits.
- Do not generate signed URLs in frontend code — signed URLs require backend secrets.
- Do not send relative signed URLs in emails or external notifications — include `prefixUrl`.
- Do not trust query-string values from signed-link flows before checking `request.hasValidSignature()`.

## Invalid Patterns

- Do not import backend `@adonisjs/core/services/url_builder` from Inertia frontend code — import frontend `urlFor` from `~/client`.
- Do not pass query strings as route params — use the third options argument with `qs`.
- Do not call `request.hasValidSignature` without invoking it — use `request.hasValidSignature()`.
- Do not expose every backend route to the frontend bundle when route filtering is required — configure `generateRegistry({ exclude: [...] })` in `adonisrc.ts`.

## Recipes

### Generate a backend URL from a named route

```ts title="app/services/post_notification_service.ts"
import { urlFor } from '@adonisjs/core/services/url_builder'
import Post from '#models/post'

export default class PostNotificationService {
  getPostUrl(post: Post) {
    return urlFor('posts.show', { id: post.id })
  }
}
```

### Generate a URL with query strings

```ts title="app/services/post_list_service.ts"
import { urlFor } from '@adonisjs/core/services/url_builder'

export function getPublishedPostsUrl() {
  return urlFor('posts.index', [], {
    qs: {
      filters: {
        status: 'published',
      },
      page: 2,
    },
  })
}
```

### Build an Edge link

```edge title="resources/views/posts/index.edge"
<a href="{{ urlFor('posts.show', { id: post.id }) }}">
  View post
</a>
```

### Build a Hypermedia link with `@link`

```edge title="resources/views/posts/index.edge"
@link({ route: 'posts.show', routeParams: { id: post.id } })
  View post
@end
```

### Redirect to an internal named route

Use `toRoute(...)` directly. Keep URL string generation for places that need a string.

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

### Build an Inertia React link with route props

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'

export default function PostsIndex({ posts }) {
  return posts.map((post) => (
    <Link key={post.id} route="posts.show" routeParams={{ id: post.id }}>
      {post.title}
    </Link>
  ))
}
```

### Build an Inertia React link with a query string

Use `href` plus frontend `urlFor(...)` when the URL needs query-string values.

```tsx title="inertia/pages/posts/index.tsx"
import { Link } from '@adonisjs/inertia/react'
import { urlFor } from '~/client'

export default function PostsIndex() {
  return (
    <Link href={urlFor('posts.index', [], { qs: { page: 2 } })}>
      Next page
    </Link>
  )
}
```

### Build an Inertia Vue link with route props

```vue title="inertia/pages/posts/index.vue"
<script setup lang="ts">
import { Link } from '@adonisjs/inertia/vue'

defineProps<{
  posts: Array<{ id: number; title: string }>
}>()
</script>

<template>
  <Link
    v-for="post in posts"
    :key="post.id"
    route="posts.show"
    :route-params="{ id: post.id }"
  >
    {{ post.title }}
  </Link>
</template>
```

### Generate a signed URL for an email

```ts title="app/mails/newsletter_mail.ts"
import { BaseMail } from '@adonisjs/mail'
import User from '#models/user'
import { appUrl } from '#config/app'
import { signedUrlFor } from '@adonisjs/core/services/url_builder'

export default class NewsletterMail extends BaseMail {
  subject = 'Weekly newsletter'

  constructor(private user: User) {
    super()
  }

  prepare() {
    const unsubscribeUrl = signedUrlFor(
      'newsletter.unsubscribe',
      { email: this.user.email },
      {
        expiresIn: '30 days',
        prefixUrl: appUrl,
      }
    )

    this.message.htmlView('emails/newsletter', {
      user: this.user,
      unsubscribeUrl,
    })
  }
}
```

### Verify a signed URL

```ts title="app/controllers/newsletter_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'

export default class NewsletterController {
  async unsubscribe({ request, response }: HttpContext) {
    if (!request.hasValidSignature()) {
      response.status(400)
      return 'Invalid or expired unsubscribe link'
    }

    const email = request.qs().email
    // Process unsubscribe request.
  }
}
```

### Exclude internal routes from the frontend URL builder

```ts title="adonisrc.ts"
import { defineConfig } from '@adonisjs/core/app'
import { generateRegistry } from '@adonisjs/assembler/hooks'

export default defineConfig({
  init: [
    generateRegistry({
      exclude: ['admin.*', /^api\.internal\./],
    }),
  ],
})
```
