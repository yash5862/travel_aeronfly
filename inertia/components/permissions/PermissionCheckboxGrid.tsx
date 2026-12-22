type PermissionOption = {
  key: string
  description: string
}

export function PermissionCheckboxGrid({
  catalog,
  selected,
  name = 'permissions[]',
  disabled = false,
}: {
  catalog: PermissionOption[]
  selected: string[]
  name?: string
  disabled?: boolean
}) {
  return (
    <div className="profile-form">
      {catalog.map((entry) => (
        <label key={entry.key} className="profile-form__label">
          <input
            type="checkbox"
            name={name}
            value={entry.key}
            defaultChecked={selected.includes(entry.key)}
            disabled={disabled}
          />{' '}
          {entry.description}
        </label>
      ))}
    </div>
  )
}
