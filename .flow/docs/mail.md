# Mail

## Contents

Read when sending emails from an AdonisJS app, choosing a mail transport, queueing delivery, or testing mail behavior.

- Choosing and configuring a mail provider for the app
- Creating a reusable application email
- Authoring responsive email content with MJML
- Queueing email delivery in the background
- Sending an email through a non-default mailer
- Attaching files to a queued email safely
- Testing that an email was queued or sent

## Recommended Defaults

- Configure mail in `config/mail.ts` and set a `default` mailer, a global `from`, and a global `replyTo`.
- Scaffold mail classes with `node ace make:mail <name>`. Use mail classes for reusable application emails and configure the message inside `prepare()`.
- Author email HTML with MJML templates. Install `mjml` if it is missing.
- Pair each HTML MJML template with a plain-text template and render both from the mail class.
- Use `await mail.sendLater(...)` for application emails so request handling does not wait on the provider.
- Switch mailers with `mail.use('<name>')` only when an email must go through a non-default provider.
- Set recipients, subject, and content on the mail class message builder. Use the global `from` and `replyTo` settings unless an email needs to override them.
- For queued attachments, save generated files first and attach them by path with `attach(...)`.
- Fake the mailer in tests with `using fake = mail.fake()` and assert against `fake.mails` instead of relying on a real provider.

## Valid Alternatives

- Use inline `html(...)` and `text(...)` only for simple one-off emails when a mail class would add unnecessary structure.
- Use `await mail.use('<name>').send(...)` or `sendLater(...)` when a specific email must bypass the default mailer.
- Use `attachData(...)` only for non-queued emails built from in-memory buffers or streams.

## Avoid By Default

- Do not send ordinary app emails from controllers as inline callbacks. Extract them into `app/mails/*.ts` classes.
- Do not author ordinary email HTML as raw inline strings by default. Use MJML templates.
- Do not queue streams or large buffers with `attachData(...)`. Persist the file and use `attach(...)`.
- Do not use the in-memory messenger as the production queue strategy. Configure a persistent messenger for production delivery.
- Do not scatter sender addresses across every email. Set `from` and `replyTo` globally in `config/mail.ts`.
- Do not switch mailers by rewriting `config/mail.ts` at runtime. Use `mail.use(...)`.
- Do not test mail flows against a real mailbox or provider by default. Fake the mailer.

## Invalid Patterns

- Do not import Nodemailer directly for ordinary app email sending. Use `@adonisjs/mail/services/main`.
- Do not call `mail.send(...)` for ordinary app mail flows that can be queued. Use `mail.sendLater(...)`.
- Do not call `mail.sendLater(...)` and assume delivery survives a restart with the default in-memory messenger.
- Do not serialize stream attachments into queued mail jobs.
- Do not couple email assertions to the real provider in tests. Fake the mailer.

## Recipes

### Configure mailers in `config/mail.ts`

```ts title="config/mail.ts"
import env from '#start/env'
import { defineConfig, transports } from '@adonisjs/mail'

const mailConfig = defineConfig({
  default: 'smtp',

  from: {
    address: 'hello@example.com',
    name: 'My App',
  },

  replyTo: {
    address: 'support@example.com',
    name: 'My App Support',
  },

  mailers: {
    smtp: transports.smtp({
      host: env.get('SMTP_HOST'),
      port: env.get('SMTP_PORT'),
      auth: {
        type: 'login',
        user: env.get('SMTP_USERNAME'),
        pass: env.get('SMTP_PASSWORD'),
      },
    }),

    resend: transports.resend({
      key: env.get('RESEND_API_KEY'),
      baseUrl: 'https://api.resend.com',
    }),
  },
})

export default mailConfig
```

### Generate a mail class

```bash
node ace make:mail verify_email
```

### Install MJML for email templates

```bash
npm i mjml
```

### Organize an email as a mail class

```ts title="app/mails/verify_email.ts"
import User from '#models/user'
import router from '@adonisjs/core/services/router'
import { BaseMail } from '@adonisjs/mail'

export default class VerifyEmailNotification extends BaseMail {
  from = 'noreply@example.com'
  subject = 'Please verify your email address'

  constructor(private user: User) {
    super()
  }

  prepare() {
    const verifyUrl = router.makeUrl('email.verify', {
      token: this.user.verificationToken,
    })

    this.message
      .to(this.user.email)
      .htmlView('emails/verify_email_html', {
        user: this.user,
        verifyUrl,
      })
      .textView('emails/verify_email_text', {
        user: this.user,
        verifyUrl,
      })
  }
}
```

### Queue a mail class through a specific mailer

```ts title="app/controllers/notifications_controller.ts"
import mail from '@adonisjs/mail/services/main'
import WeeklyReportNotification from '#mails/weekly_report'

await mail.use('resend').sendLater(new WeeklyReportNotification('user@example.com'))
```

### Author the HTML template with MJML

```edge title="resources/views/emails/verify_email_html.edge"
@mjml()
  <mjml>
    <mj-body>
      <mj-section>
        <mj-column>
          <mj-text font-size="20px" color="#333333">
            Verify your email address
          </mj-text>
          <mj-text>
            Hello {{ user.fullName ?? user.email }},
          </mj-text>
          <mj-button href="{{ verifyUrl }}">
            Verify email
          </mj-button>
        </mj-column>
      </mj-section>
    </mj-body>
  </mjml>
@end
```

### Author the plain-text template

```edge title="resources/views/emails/verify_email_text.edge"
Verify your email address

Hello {{ user.fullName ?? user.email }},

Open this link to verify your email:
{{ verifyUrl }}
```

### Queue a mail class for delivery

```ts title="app/controllers/users_controller.ts"
import type { HttpContext } from '@adonisjs/core/http'
import mail from '@adonisjs/mail/services/main'
import VerifyEmailNotification from '#mails/verify_email'
import User from '#models/user'

export default class UsersController {
  async store({ request }: HttpContext) {
    const user = await User.create(request.all())

    await mail.sendLater(new VerifyEmailNotification(user))

    return user
  }
}
```

### Attach a file by path

```ts title="app/mails/invoice_notification.ts"
import app from '@adonisjs/core/services/app'
import Invoice from '#models/invoice'
import { BaseMail } from '@adonisjs/mail'

export default class InvoiceNotification extends BaseMail {
  constructor(private invoice: Invoice) {
    super()
  }

  prepare() {
    this.message
      .to(this.invoice.customerEmail)
      .subject('Your invoice')
      .attach(app.makePath(`storage/invoices/${this.invoice.fileName}`), {
        filename: 'invoice.pdf',
        contentType: 'application/pdf',
      })
  }
}
```

### Test queued mail with the fake mailer

```ts title="tests/functional/users/register.spec.ts"
import { test } from '@japa/runner'
import mail from '@adonisjs/mail/services/main'
import VerifyEmailNotification from '#mails/verify_email'

test.group('Users | register', () => {
  test('queues verification email on registration', async ({ client }) => {
    using fake = mail.fake()

    await client
      .post('/register')
      .form({ email: 'user@example.com', password: 'secret123' })

    fake.mails.assertQueued(VerifyEmailNotification, ({ message }) => {
      return message
        .hasTo('user@example.com')
        .hasSubject('Please verify your email address')
    })
  })
})
```
