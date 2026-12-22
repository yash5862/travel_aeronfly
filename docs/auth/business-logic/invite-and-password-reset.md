# Invite set-password and forgot-password

## Invite

- There is no public `/register`.
- Invite and admin reset links use `/account/set-password/:token`.
- Tokens are stored hashed in `account_password_setup_tokens`. The creating flow keeps the set-password path so it can be shown when mail is not configured.
- An invalid or expired token flashes `This link is invalid or has expired. Request a new one from your administrator.` and returns to login.
- Setting a password clears `must_change_password` and signs the user in, unless TOTP is enabled.

## Forgot password

- `/forgot-password` accepts email or 10-digit mobile.
- Reset requires a registered mobile number.
- Email and mobile codes are stored hashed in `verification_codes`. Mail is not configured in this app, so codes are persisted and are not logged.
- Both channels must be verified before `/reset-password`.
- A successful reset revokes other sessions and returns to login.

## Login

- Email or 10-digit mobile plus password.
- Locked and deactivated accounts cannot sign in.
- Accounts with `must_change_password` cannot sign in until the invite link is used.
- When TOTP is enabled, password login goes to `/login/totp-challenge` before the dashboard.
