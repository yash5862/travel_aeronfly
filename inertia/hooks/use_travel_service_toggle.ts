import { useState } from 'react'
import { router } from '@inertiajs/react'

export type TravelServiceToggleKey = 'flight' | 'hotel' | 'bus' | 'transfer' | 'insurance'

type SavePayload = {
  enabled: boolean
  disabledReason?: string
}

export function useTravelServiceToggle(
  serviceKey: TravelServiceToggleKey,
  canUpdate: boolean,
  options: { reloadOnly?: string[] } = {}
) {
  const [disableDialogOpen, setDisableDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const save = (payload: SavePayload) => {
    if (!canUpdate) {
      return
    }

    setSaving(true)
    router.put(`/admin/system-settings/travel-services/${serviceKey}`, payload, {
      preserveScroll: true,
      only: options.reloadOnly,
      onFinish: () => {
        setSaving(false)
        setDisableDialogOpen(false)
      },
    })
  }

  const handleToggle = (nextEnabled: boolean) => {
    if (!canUpdate || saving) {
      return
    }

    if (nextEnabled) {
      save({ enabled: true })
      return
    }

    setDisableDialogOpen(true)
  }

  const closeDisableDialog = () => {
    if (!saving) {
      setDisableDialogOpen(false)
    }
  }

  const confirmDisable = (reason: string) => {
    save({ enabled: false, disabledReason: reason })
  }

  return {
    disableDialogOpen,
    saving,
    handleToggle,
    closeDisableDialog,
    confirmDisable,
  }
}
