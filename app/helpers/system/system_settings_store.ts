import SystemSetting from '#models/system_setting'

export async function readSystemSetting(key: string): Promise<string | null> {
  const row = await SystemSetting.findBy('key', key)
  if (!row) {
    return null
  }
  return row.value
}

export async function writeSystemSetting(key: string, value: string): Promise<void> {
  await SystemSetting.updateOrCreate({ key }, { value })
}
