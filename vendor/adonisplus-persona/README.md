# @adonisplus/persona

<br />

![][typescript-image]
[![license-image]][license-url]

## Introduction

Profile management modules for AdonisJS. Handle email verification, password resets, and TOTP-based two-factor authentication through dedicated, composable Lucid mixins.

## Features

- **Email management** — email verification tokens with a database-backed provider. Apply the mixin to your User model and get `verifyEmail` flows out of the box.
- **Password management** — secure password reset tokens with expiry and single-use guarantees.
- **TOTP / 2FA** — time-based one-time password support via `otpauth`, with QR code generation for authenticator apps.
- **Lucid mixins** — each module ships as a mixin you compose onto your model. Use one, two, or all three.

## Setup

Install the package from npm.

```sh
node ace add @adonisplus/persona
```

## Documentation

The documentation is available on the [AdonisJS Plus website](https://plus.adonisjs.com).

## Quick look

```ts
// Import the modules you need
import { withEmailManagement } from '@adonisplus/persona/email'
import { withPasswordManagement } from '@adonisplus/persona/password'
import { withTotpManagement } from '@adonisplus/persona/totp'

// Compose mixins onto your User model
class User extends compose(
  BaseModel,
  withEmailManagement,
  withPasswordManagement,
  withTotpManagement
) {}
```

## License

AdonisJS Persona is open-sourced software licensed under the [MIT license](LICENSE.md).

[typescript-image]: https://img.shields.io/badge/Typescript-294E80.svg?style=for-the-badge&logo=typescript
[license-url]: LICENSE.md
[license-image]: https://img.shields.io/github/license/adonisplus/kit?style=for-the-badge
