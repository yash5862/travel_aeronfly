import { test } from '@japa/runner'
import AccountPasswordSetupService from '#services/auth/account_password_setup_service'
import VerificationCodeService from '#services/auth/verification_code_service'
import { asBrowserPage, createUserWithRole, passwordMatches, seedRoles } from '#tests/helpers'

async function signIn(client: any, email: string, password = 'Password@123') {
  return client.post('/login').form({ login: email, password }).redirects(0)
}

test.group('Account auth and profile', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('returns 404 for guest register', async ({ client }) => {
    const getRegister = await client.get('/register')
    getRegister.assertStatus(404)
    getRegister.assertTextIncludes('errors/not_found')

    const postRegister = await client.post('/register').form({ email: 'new@latrixworld.in' })
    postRegister.assertStatus(404)
  })

  test('lets a signed-in retailer open profile without extra permissions', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const profile = await asBrowserPage(
      client.get('/dashboard/profile').withSession(login.session())
    )
    profile.assertStatus(200)
    profile.assertTextIncludes('dashboard/profile')

    const passwordPage = await asBrowserPage(
      client.get('/dashboard/profile/password').withSession(login.session())
    )
    passwordPage.assertStatus(200)
    passwordPage.assertTextIncludes('dashboard/profile_password')
  })

  test('does not add a KYC profile tab', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const response = await client.get('/dashboard/profile/kyc').withSession(login.session())
    response.assertStatus(404)
  })

  test('changes the signed-in user password', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const update = await client
      .put('/dashboard/profile/password')
      .withSession(login.session())
      .form({
        currentPassword: 'Password@123',
        newPassword: 'NewPassword@123',
        newPasswordConfirmation: 'NewPassword@123',
      })
      .redirects(0)

    update.assertStatus(302)
    update.assertFlashMessage('success', 'Password changed successfully.')

    await user.refresh()
    assert.isTrue(await passwordMatches(user, 'NewPassword@123'))

    const relogin = await signIn(client, 'retailer@latrixworld.in', 'NewPassword@123')
    relogin.assertStatus(302)
    relogin.assertHeader('location', '/dashboard')
  })

  test('sets a password from an invite token and signs in', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'invitee@latrixworld.in',
      roleSlug: 'retailer',
    })
    user.mustChangePassword = true
    await user.save()

    const issued = await AccountPasswordSetupService.issue(user, 'activation')

    const page = await asBrowserPage(client.get(issued.path))
    page.assertStatus(200)
    page.assertTextIncludes('auth/account_set_password')

    const submit = await client
      .post(issued.path)
      .form({
        newPassword: 'InvitePass@123',
        newPasswordConfirmation: 'InvitePass@123',
      })
      .redirects(0)

    submit.assertStatus(302)
    submit.assertHeader('location', '/dashboard')

    await user.refresh()
    assert.isFalse(user.mustChangePassword)
    assert.isTrue(await passwordMatches(user, 'InvitePass@123'))
  })

  test('rejects an invalid invite token', async ({ client }) => {
    const response = await client.get('/account/set-password/not-a-real-token').redirects(0)
    response.assertStatus(302)
    response.assertHeader('location', '/login')
    response.assertFlashMessage(
      'error',
      'This link is invalid or has expired. Request a new one from your administrator.'
    )
  })

  test('resets a password after email and mobile codes', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'reset@latrixworld.in',
      phone: '9876543210',
      roleSlug: 'retailer',
    })

    const start = await client
      .post('/forgot-password')
      .form({ login: 'reset@latrixworld.in' })
      .redirects(0)
    start.assertStatus(302)
    start.assertHeader('location', '/forgot-password/verify')

    const emailCode = VerificationCodeService.lastIssuedCodeForTests(user.id, 'email')
    const phoneCode = VerificationCodeService.lastIssuedCodeForTests(user.id, 'phone')
    assert.isString(emailCode)
    assert.isString(phoneCode)

    const verifyEmail = await client
      .post('/forgot-password/verify/email')
      .withSession(start.session())
      .form({ code: emailCode })
      .redirects(0)
    verifyEmail.assertStatus(302)

    const verifyPhone = await client
      .post('/forgot-password/verify/phone')
      .withSession(verifyEmail.session())
      .form({ code: phoneCode })
      .redirects(0)
    verifyPhone.assertStatus(302)
    verifyPhone.assertHeader('location', '/reset-password')

    const reset = await client
      .post('/reset-password')
      .withSession(verifyPhone.session())
      .form({
        newPassword: 'ResetPass@123',
        newPasswordConfirmation: 'ResetPass@123',
      })
      .redirects(0)
    reset.assertStatus(302)
    reset.assertHeader('location', '/login')

    await user.refresh()
    assert.isTrue(await passwordMatches(user, 'ResetPass@123'))
  })

  test('challenges TOTP after password login when 2FA is enabled', async ({ client }) => {
    const user = await createUserWithRole({
      email: 'totp@latrixworld.in',
      roleSlug: 'retailer',
    })
    await user.generateSecret()
    const totp = user.createTotp(user.getEnrollmentSecret().release())
    await user.enableTwoFactor(totp.generate())
    await user.refresh()

    const login = await signIn(client, 'totp@latrixworld.in')
    login.assertStatus(302)
    login.assertHeader('location', '/login/totp-challenge')

    const challenge = await asBrowserPage(
      client.get('/login/totp-challenge').withSession(login.session())
    )
    challenge.assertStatus(200)
    challenge.assertTextIncludes('auth/totp_challenge')

    const verified = await client
      .post('/login/totp-challenge')
      .withSession(login.session())
      .form({ code: totp.generate() })
      .redirects(0)
    verified.assertStatus(302)
    verified.assertHeader('location', '/dashboard')
  })

  test('blocks login until an invite password is set', async ({ client }) => {
    const user = await createUserWithRole({
      email: 'pending@latrixworld.in',
      roleSlug: 'retailer',
    })
    user.mustChangePassword = true
    await user.save()

    const login = await signIn(client, 'pending@latrixworld.in')
    login.assertStatus(302)
    login.assertFlashMessage(
      'error',
      'Activate your account using the link sent to your email and mobile.'
    )
  })

  test('renders forgot password for a guest', async ({ client }) => {
    const response = await asBrowserPage(client.get('/forgot-password'))
    response.assertStatus(200)
    response.assertTextIncludes('auth/forgot_password')
  })
})
