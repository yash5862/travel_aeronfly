import { useEffect, useState } from 'react'

export type PickedMember = {
  id: number
  fullName: string | null
  email: string
  roleName: string | null
}

export function MemberPicker({
  label,
  value,
  onChange,
}: {
  label: string
  value: PickedMember | null
  onChange: (member: PickedMember | null) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PickedMember[]>([])

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      return
    }
    const timer = window.setTimeout(() => {
      void fetch(`/members/search.json?q=${encodeURIComponent(query.trim())}`, {
        headers: { Accept: 'application/json' },
      })
        .then((response) => (response.ok ? response.json() : []))
        .then((payload: PickedMember[]) => setResults(Array.isArray(payload) ? payload : []))
        .catch(() => setResults([]))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  return (
    <div className="profile-form__group">
      <label className="profile-form__label">{label}</label>
      {value ? (
        <p>
          {value.fullName ?? value.email}
          {value.roleName ? ` · ${value.roleName}` : ''}{' '}
          <button type="button" className="dash-btn dash-btn--xs dash-btn--secondary" onClick={() => onChange(null)}>
            Change
          </button>
        </p>
      ) : (
        <>
          <input
            className="profile-form__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email, or mobile"
          />
          {results.length > 0 ? (
            <ul className="members-tree-browse">
              {results.map((member) => (
                <li key={member.id}>
                  <button
                    type="button"
                    className="dash-btn dash-btn--secondary"
                    onClick={() => {
                      onChange(member)
                      setQuery('')
                      setResults([])
                    }}
                  >
                    {member.fullName ?? member.email}
                    {member.roleName ? ` · ${member.roleName}` : ''}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </div>
  )
}
