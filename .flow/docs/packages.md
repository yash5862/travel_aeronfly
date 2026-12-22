# Supported AdonisJS packages

When a required harness doc is missing from this folder, find the entry below whose `Owns docs` list contains the missing filename. The corresponding package is not installed in this app.

When a doc is owned by more than one package (e.g. `authorization.md` is owned by both `@adonisjs/bouncer` and `@adonisplus/permissions`), surface every option to the user and let them pick.

## @adonisjs/core (v7.x)

- Purpose: Framework core. Routing, HTTP context, request, controllers, middleware, response, exception handling, transformers, design system, and testing helpers.
- Install: Always installed in every AdonisJS app. If missing, the project is not an AdonisJS app.
- Owns docs: `routing.md`, `http-context.md`, `request.md`, `url-builder.md`, `middleware.md`, `controllers.md`, `response.md`, `exception-handling.md`, `transformers.md`, `design-system.md`, `testing.md`

## @adonisjs/drive (v4.x)

- Purpose: File storage abstraction. Uploads, persistence, serving public and private files.
- Install: `node ace add @adonisjs/drive`
- Owns docs: `file-uploads.md`

## @adonisjs/auth (v10.x)

- Purpose: Authentication. Guards, route protection, accessing the signed-in user.
- Install: `node ace add @adonisjs/auth`
- Owns docs: `authentication.md`

## @adonisjs/mail (v10.x)

- Purpose: Email sending. Mailer setup, sending and queueing emails, reusable mail classes, mail testing.
- Install: `node ace add @adonisjs/mail`
- Owns docs: `mail.md`

## @adonisjs/session (v8.x)

- Purpose: Session storage. Request-to-request state, flash messages, old input, intended URLs, session regeneration.
- Install: `node ace add @adonisjs/session`
- Owns docs: `session.md`

## @adonisjs/bouncer (v4.x)

- Purpose: Authorization via policies. Contextual checks like "only creator can delete this resource".
- Install: `node ace add @adonisjs/bouncer`
- Owns docs: `authorization.md`

## @adonisplus/permissions (v0.x)

- Purpose: Authorization via permission keys (RBAC). Coarse role/permission gating.
- Install: `node ace add @adonisplus/permissions`
- Owns docs: `authorization.md`
- Supersedes: `@adonisjs/bouncer`

## @adonisjs/inertia (v4.x — React) / (v2.x — Vue)

- Purpose: Inertia adapter for AdonisJS. Inertia pages, props, layouts, and frontend data flow.
- Install: `node ace add @adonisjs/inertia`
- Owns docs: `frontend.md` (Inertia React or Inertia Vue stacks only)

## @adonisjs/lucid (v22.x)

- Purpose: ORM + database migrations. Lucid models, relationships, query builder, transactions, pagination, schema rules.
- Install: `node ace add @adonisjs/lucid`
- Owns docs: `migrations.md`, `model-relationships.md`, `models.md`, `query-builder.md`, `schema-rules.md`, `transactions.md`, `pagination.md`

## @vinejs/vine (v4.x)

- Purpose: Validation. Validators for request bodies and uploaded files.
- Install: `node ace add @vinejs/vine`
- Owns docs: `validation.md`
