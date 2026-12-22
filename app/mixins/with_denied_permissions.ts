import type { BaseModel } from '@adonisjs/lucid/orm'
import type { NormalizeConstructor } from '@adonisjs/core/types/helpers'

export interface HasDeniedPermissionsRow {
  deniedPermissions: string[]
  getPermissions(): Promise<string[]>
  denyPermission(permission: string): Promise<void>
  denyPermissions(permissions: string[]): Promise<void>
  syncDeniedPermissions(permissions: string[]): Promise<void>
  undenyPermission(permission: string): Promise<void>
  undenyPermissions(permissions: string[]): Promise<void>
  restoreToRoleDefaults(): Promise<void>
}

export type HasDeniedPermissions<Model extends NormalizeConstructor<typeof BaseModel>> = Model & {
  new (...args: any[]): HasDeniedPermissionsRow
}

export function withDeniedPermissions() {
  return function HasDeniedPermissionsMixin<Model extends NormalizeConstructor<typeof BaseModel>>(
    superclass: Model
  ): HasDeniedPermissions<Model> {
    class HasDeniedPermissions extends superclass {
      static boot() {
        if (!this.hasOwnProperty('booted')) (this as any).booted = false
        if ((this as any).booted === true) return
        super.boot()
        this.$addColumn('deniedPermissions', {
          columnName: 'denied_permissions',
          prepare: (value: string[]) => JSON.stringify(value ?? []),
          consume: (value: string | null) => {
            if (!value) return []
            return typeof value === 'string' ? JSON.parse(value) : value
          },
        })
      }

      async getPermissions(): Promise<string[]> {
        // @ts-expect-error super has getPermissions from withPermissions/withRoles mixins
        const existing: string[] = await super.getPermissions()
        const denied = new Set((this as any).deniedPermissions ?? [])
        return existing.filter((permission: string) => !denied.has(permission))
      }

      async denyPermission(permission: string): Promise<void> {
        await this.denyPermissions([permission])
      }

      async denyPermissions(permissions: string[]): Promise<void> {
        const current = new Set((this as any).deniedPermissions ?? [])
        for (const permission of permissions) current.add(permission)
        ;(this as any).deniedPermissions = [...current]
        await (this as any).save()
      }

      async syncDeniedPermissions(permissions: string[]): Promise<void> {
        ;(this as any).deniedPermissions = [...new Set(permissions)]
        await (this as any).save()
      }

      async undenyPermission(permission: string): Promise<void> {
        await this.undenyPermissions([permission])
      }

      async undenyPermissions(permissions: string[]): Promise<void> {
        const toRemove = new Set(permissions)
        ;(this as any).deniedPermissions = ((this as any).deniedPermissions ?? []).filter(
          (permission: string) => !toRemove.has(permission)
        )
        await (this as any).save()
      }

      async restoreToRoleDefaults(): Promise<void> {
        ;(this as any).permissions = []
        ;(this as any).deniedPermissions = []
        await (this as any).save()
      }
    }

    return HasDeniedPermissions as unknown as Model & {
      new (...args: any[]): HasDeniedPermissionsRow
    }
  }
}
