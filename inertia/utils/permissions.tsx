import { usePage } from '@inertiajs/react'
import type { ReactNode } from 'react'

export type PermissionKey = string

type GuardProps = {
  for: PermissionKey | PermissionKey[]
  match?: 'any' | 'all'
  children: ReactNode
}

export function Guard({ for: required, match = 'any', children }: GuardProps) {
  const { props } = usePage<{ userPermissions?: PermissionKey[] }>()
  const granted = props.userPermissions ?? []
  const keys = Array.isArray(required) ? required : [required]

  const allowed =
    match === 'all'
      ? keys.every((key) => granted.includes(key))
      : keys.some((key) => granted.includes(key))

  if (!allowed) {
    return null
  }

  return <>{children}</>
}
