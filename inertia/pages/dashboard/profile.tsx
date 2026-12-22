import { useState } from 'react'
import DashboardBreadcrumb from '~/components/dashboard/DashboardBreadcrumb'
import ProfileSidebar from '~/components/dashboard/ProfileSidebar'
import ProfileAvatar from '~/components/dashboard/ProfileAvatar'
import '~/css/profile.css'
import { usePage, Form } from '@inertiajs/react'

type SharedUser = {
  fullName: string | null
  email: string
  phone?: string | null
  state?: string | null
  city?: string | null
  pincode?: string | null
  address?: string | null
  profilePicture?: string | null
  initials?: string
  roleName?: string | null
  emailVerified?: boolean
  phoneVerified?: boolean
}

export default function Profile() {
  const { props, url } = usePage<{ user?: SharedUser | null; errors?: Record<string, string> }>()
  const user = props.user
  const errors = props.errors ?? {}
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [state, setState] = useState(user?.state ?? '')
  const [city, setCity] = useState(user?.city ?? '')
  const [pincode, setPincode] = useState(user?.pincode ?? '')
  const [address, setAddress] = useState(user?.address ?? '')

  if (!user) {
    return null
  }

  const initials = user.initials ?? (user.fullName ?? user.email).slice(0, 2).toUpperCase()

  return (
    <>
      <DashboardBreadcrumb
        items={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Profile' },
          { label: 'Profile Details' },
        ]}
      />

      <div className="profile-layout">
        <ProfileSidebar currentPath={url.split('?')[0]} />

        <div className="profile-content">
          <div className="profile-card">
            <div className="profile-card__header">
              <ProfileAvatar src={user.profilePicture} initials={initials} size="lg" />
              <div className="profile-card__header-info">
                <h1 className="profile-card__name">{user.fullName ?? user.email.split('@')[0]}</h1>
                {user.roleName ? <p className="profile-card__role">{user.roleName}</p> : null}
                <p className="profile-card__email">{user.email}</p>
                <p className="profile-card__phone">
                  {user.phone ? `+91 ${user.phone}` : 'No mobile number set'}
                </p>
              </div>
            </div>
          </div>

          <div className="profile-card">
            <h2 className="profile-card__title">Profile picture</h2>
            <p className="profile-card__subtitle">Upload a JPG, PNG, or WebP image up to 2 MB.</p>
            <div className="profile-card__divider" />
            <Form
              action="/dashboard/profile/picture"
              method="post"
              encType="multipart/form-data"
              className="profile-form"
            >
              {({ processing }: { processing: boolean }) => (
                <>
                  <div className="profile-form__group">
                    <label className="profile-form__label" htmlFor="profilePicture">
                      Profile picture
                    </label>
                    <input
                      className="profile-form__input"
                      type="file"
                      id="profilePicture"
                      name="profilePicture"
                      accept="image/jpeg,image/png,image/webp"
                    />
                  </div>
                  <div className="profile-form__actions">
                    <button
                      type="submit"
                      className="profile-form__btn profile-form__btn--primary"
                      disabled={processing}
                    >
                      {processing ? 'Uploading...' : 'Upload picture'}
                    </button>
                  </div>
                </>
              )}
            </Form>
          </div>

          <div className="profile-card">
            <h2 className="profile-card__title">Profile Details</h2>
            <p className="profile-card__subtitle">Update your personal and business information</p>
            <div className="profile-card__divider" />

            <Form action="/dashboard/profile" method="put" className="profile-form profile-form--contact">
              {({ processing }: { processing: boolean }) => (
                <>
                  <div className="profile-form__row">
                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="fullName">
                        Full Name
                      </label>
                      <input
                        className={`profile-form__input${errors.fullName ? ' profile-form__input--error' : ''}`}
                        type="text"
                        id="fullName"
                        name="fullName"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="Enter your full name"
                      />
                      {errors.fullName ? (
                        <span className="profile-form__error">{errors.fullName}</span>
                      ) : null}
                    </div>

                    <div className="profile-form__group">
                      <label className="profile-form__label">Mobile Number</label>
                      <div className="profile-form__readonly-value">
                        {user.phone ? `+91 ${user.phone}` : 'Not set'}
                      </div>
                    </div>
                  </div>

                  <div className="profile-form__row profile-form__row--location">
                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="state">
                        State
                      </label>
                      <input
                        className="profile-form__input"
                        type="text"
                        id="state"
                        name="state"
                        value={state}
                        onChange={(event) => setState(event.target.value)}
                      />
                    </div>
                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="city">
                        City
                      </label>
                      <input
                        className="profile-form__input"
                        type="text"
                        id="city"
                        name="city"
                        value={city}
                        onChange={(event) => setCity(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="profile-form__row">
                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="pincode">
                        Pincode
                      </label>
                      <input
                        className={`profile-form__input${errors.pincode ? ' profile-form__input--error' : ''}`}
                        type="text"
                        id="pincode"
                        name="pincode"
                        value={pincode}
                        onChange={(event) =>
                          setPincode(event.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        inputMode="numeric"
                        maxLength={6}
                      />
                      {errors.pincode ? (
                        <span className="profile-form__error">{errors.pincode}</span>
                      ) : null}
                    </div>

                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="email">
                        Email
                      </label>
                      <input
                        className="profile-form__input profile-form__input--disabled"
                        type="email"
                        id="email"
                        value={user.email}
                        disabled
                      />
                      <span className="profile-form__hint">Email cannot be changed</span>
                    </div>
                  </div>

                  <div className="profile-form__group">
                    <label className="profile-form__label" htmlFor="address">
                      Address
                    </label>
                    <textarea
                      className="profile-form__textarea"
                      id="address"
                      name="address"
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="profile-form__actions">
                    <button
                      type="submit"
                      className="profile-form__btn profile-form__btn--primary"
                      disabled={processing}
                    >
                      {processing ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </>
              )}
            </Form>
          </div>
        </div>
      </div>
    </>
  )
}
