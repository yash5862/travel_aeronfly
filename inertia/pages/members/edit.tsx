import { useState } from 'react'
import { AdminFormPage } from '~/components/admin/AdminFormPage'
import { FormCard, FormStack, FormInput, FormActions, DashboardButton } from '~/components/forms'
import { PermissionDrawer, type PermissionOption } from '~/components/permissions/PermissionDrawer'
import { MemberEditSidebar } from '~/components/members/MemberEditSidebar'
import {
  MemberParentCandidateSearch,
  type ParentCandidate,
} from '~/components/members/MemberParentCandidateSearch'
import { Guard } from '~/utils/permissions'
import '~/css/members.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, router, usePage, Form, Link } from '@inertiajs/react'

type Member = {
  id: number
  fullName: string | null
  email: string
  phone: string | null
  state: string | null
  city: string | null
  pincode: string | null
  address: string | null
  roleName: string | null
  roleSlug: string | null
  status: string
  parentId: number | null
  mustChangePassword: boolean
  hasTpin: boolean
  isTwoFactorEnabled: boolean
  isLocked: boolean
  isDeactivated: boolean
}

type ParentSummary = {
  id: number
  fullName: string | null
  email: string
  roleName: string | null
}

type Section = 'details' | 'parent' | 'role' | 'password' | '2fa' | 'tpin'

export default function MembersEdit({
  member,
  parent,
  section = 'details',
  returnPath,
  membersReadOnly,
  canUpdate,
  canChangeParent,
  canChangeRole,
  roleChangeOptions,
  canReset2fa,
  canResetTpin,
  canResendInvite,
}: {
  member: Member
  parent: ParentSummary | null
  section?: Section
  returnPath: string
  membersReadOnly: boolean
  canUpdate: boolean
  canChangeParent: boolean
  canChangeRole: boolean
  roleChangeOptions: Array<{ slug: string; name: string }>
  canReset2fa: boolean
  canResetTpin: boolean
  canResendInvite: boolean
}) {
  const [reason, setReason] = useState('')
  const [selectedParent, setSelectedParent] = useState<ParentCandidate | null>(null)
  const [selectedRole, setSelectedRole] = useState(roleChangeOptions[0]?.slug ?? '')
  const { props } = usePage<{ userPermissions?: string[] }>()
  const canEditPermissions = (props.userPermissions ?? []).includes('admin:permission.update')
  const [permMode, setPermMode] = useState<'view' | 'edit'>('view')
  const [permissions, setPermissions] = useState<{
    roleName: string | null
    rolePermissions: string[]
    permissionCatalog: PermissionOption[]
    grantedPermissions: string[]
    deniedPermissions: string[]
  } | null>(null)

  const loadPermissions = async () => {
    const response = await fetch(`/admin/members/${member.id}/permissions`, {
      headers: { Accept: 'application/json' },
    })
    if (response.ok) {
      setPermissions(await response.json())
      setPermMode('view')
    }
  }

  return (
    <>
      <Head title={member.fullName ?? member.email} />
      <AdminFormPage
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Members', href: returnPath },
          { label: member.fullName ?? member.email },
        ]}
        maxWidth={1120}
      >
        <div className="profile-layout">
          <MemberEditSidebar
            memberId={member.id}
            activeSection={section}
            canChangeParent={canChangeParent}
            canChangeRole={canChangeRole}
            canResetPassword={canUpdate}
            canReset2fa={canReset2fa}
            canResetTpin={canResetTpin}
          />
          <div className="profile-content">
            {section === 'details' ? (
              <>
                <FormCard
                  title={member.fullName ?? member.email}
                  description={`${member.roleName ?? 'Member'} · ${member.status}`}
                >
                  <Form action={`/members/${member.id}/profile`} method="put">
                    <FormStack>
                      <FormInput
                        label="Full name"
                        name="fullName"
                        defaultValue={member.fullName ?? ''}
                        disabled={!canUpdate}
                      />
                      <FormInput
                        label="Email"
                        name="email"
                        defaultValue={member.email}
                        disabled={!canUpdate}
                      />
                      <FormInput
                        label="Mobile"
                        name="phone"
                        defaultValue={member.phone ?? ''}
                        disabled={!canUpdate}
                      />
                      <FormInput
                        label="State"
                        name="state"
                        defaultValue={member.state ?? ''}
                        disabled={!canUpdate}
                      />
                      <FormInput
                        label="City"
                        name="city"
                        defaultValue={member.city ?? ''}
                        disabled={!canUpdate}
                      />
                      <FormInput
                        label="Pincode"
                        name="pincode"
                        defaultValue={member.pincode ?? ''}
                        disabled={!canUpdate}
                      />
                      <FormInput
                        label="Address"
                        name="address"
                        defaultValue={member.address ?? ''}
                        disabled={!canUpdate}
                      />
                      {canUpdate ? (
                        <FormActions>
                          <DashboardButton type="submit">Save profile</DashboardButton>
                        </FormActions>
                      ) : null}
                    </FormStack>
                  </Form>
                </FormCard>

                {!membersReadOnly ? (
                  <FormCard title="Account actions">
                    <FormStack>
                      {canResendInvite && member.mustChangePassword ? (
                        <Form action={`/members/${member.id}/resend-invite`} method="post">
                          <DashboardButton type="submit" variant="secondary">
                            Resend invite
                          </DashboardButton>
                        </Form>
                      ) : null}
                      <FormInput
                        label="Reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                      />
                      {!member.isLocked && !member.isDeactivated ? (
                        <Form action={`/members/${member.id}/lock`} method="post">
                          <input type="hidden" name="reason" value={reason} />
                          <DashboardButton type="submit" variant="danger">
                            Lock
                          </DashboardButton>
                        </Form>
                      ) : null}
                      {member.isLocked ? (
                        <Form action={`/members/${member.id}/unlock`} method="post">
                          <input type="hidden" name="reason" value={reason} />
                          <DashboardButton type="submit">Unlock</DashboardButton>
                        </Form>
                      ) : null}
                      {!member.isDeactivated ? (
                        <Form action={`/members/${member.id}/deactivate`} method="post">
                          <input type="hidden" name="reason" value={reason} />
                          <DashboardButton type="submit" variant="danger">
                            Deactivate
                          </DashboardButton>
                        </Form>
                      ) : (
                        <Form action={`/members/${member.id}/reactivate`} method="post">
                          <input type="hidden" name="reason" value={reason} />
                          <DashboardButton type="submit">Reactivate</DashboardButton>
                        </Form>
                      )}
                    </FormStack>
                  </FormCard>
                ) : null}

                <Guard for="admin:permission.view">
                  <FormCard
                    title="Permissions"
                    headerAction={
                      <DashboardButton
                        type="button"
                        variant="secondary"
                        onClick={() => void loadPermissions()}
                      >
                        Open
                      </DashboardButton>
                    }
                  >
                    <p className="travel-note">Open the drawer to view or edit grants and denials.</p>
                  </FormCard>
                </Guard>
              </>
            ) : null}

            {section === 'parent' && canChangeParent ? (
              <FormCard title="Change parent" description="Search for a parent in your network.">
                <p>
                  Current parent:{' '}
                  {parent ? `${parent.fullName ?? parent.email}${parent.roleName ? ` · ${parent.roleName}` : ''}` : 'None'}
                </p>
                <Form action={`/members/${member.id}/parent`} method="put">
                  <FormStack>
                    <MemberParentCandidateSearch
                      memberId={member.id}
                      value={selectedParent}
                      onChange={setSelectedParent}
                    />
                    <input type="hidden" name="parentId" value={selectedParent?.id ?? ''} />
                    <FormActions>
                      <DashboardButton type="submit" disabled={!selectedParent}>
                        Save parent
                      </DashboardButton>
                    </FormActions>
                  </FormStack>
                </Form>
              </FormCard>
            ) : null}

            {section === 'role' && canChangeRole ? (
              <FormCard title="Change role" description="Assign another network role this account can hold.">
                <Form action={`/members/${member.id}/role`} method="put">
                  <FormStack>
                    <p>Current role: {member.roleName ?? 'Unknown'}</p>
                    <label className="profile-form__group" htmlFor="member-change-role">
                      <span className="profile-form__label">New role</span>
                      <select
                        id="member-change-role"
                        className="profile-form__input"
                        name="roleSlug"
                        value={selectedRole}
                        onChange={(event) => setSelectedRole(event.target.value)}
                      >
                        {roleChangeOptions.map((option) => (
                          <option key={option.slug} value={option.slug}>
                            {option.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <FormActions>
                      <DashboardButton type="submit" disabled={!selectedRole}>
                        Save role
                      </DashboardButton>
                    </FormActions>
                  </FormStack>
                </Form>
              </FormCard>
            ) : null}

            {section === 'password' && canUpdate ? (
              <FormCard title="Password" description="Issue a password reset for this member.">
                <Form action={`/members/${member.id}/reset-password`} method="post">
                  <DashboardButton type="submit" variant="secondary">
                    Reset password
                  </DashboardButton>
                </Form>
              </FormCard>
            ) : null}

            {section === '2fa' && canReset2fa ? (
              <FormCard
                title="2FA"
                description={member.isTwoFactorEnabled ? 'Two-factor authentication is on.' : 'Two-factor authentication is off.'}
              >
                <Form action={`/members/${member.id}/reset-2fa`} method="post">
                  <DashboardButton type="submit" variant="secondary">
                    Reset 2FA
                  </DashboardButton>
                </Form>
              </FormCard>
            ) : null}

            {section === 'tpin' && canResetTpin ? (
              <FormCard title="TPIN" description={member.hasTpin ? 'A TPIN is set.' : 'No TPIN is set.'}>
                <Form action={`/members/${member.id}/reset-tpin`} method="post">
                  <FormStack>
                    <FormInput label="New TPIN" name="newTpin" />
                    <DashboardButton type="submit" variant="secondary">
                      Reset TPIN
                    </DashboardButton>
                  </FormStack>
                </Form>
              </FormCard>
            ) : null}

            {permissions ? (
              <PermissionDrawer
                open
                onClose={() => setPermissions(null)}
                mode={permMode}
                onModeChange={setPermMode}
                roleName={permissions.roleName ?? member.roleName ?? 'Member'}
                rolePermissions={permissions.rolePermissions ?? []}
                userName={member.fullName ?? member.email}
                grantedPermissions={permissions.grantedPermissions}
                deniedPermissions={permissions.deniedPermissions}
                permissionCatalog={permissions.permissionCatalog}
                canEdit={canEditPermissions && !membersReadOnly}
                onSave={(payload) => {
                  router.put(`/admin/members/${member.id}/permissions`, payload, {
                    onSuccess: () => setPermissions(null),
                  })
                }}
                onRestore={() => {
                  router.delete(`/admin/members/${member.id}/permissions`, {
                    onSuccess: () => setPermissions(null),
                  })
                }}
              />
            ) : null}

            <p>
              <Link href={returnPath}>Back to list</Link>
            </p>
          </div>
        </div>
      </AdminFormPage>
    </>
  )
}
