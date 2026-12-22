import { useEffect, useState } from 'react'

export type ParentCandidate = {
  id: number
  fullName: string | null
  email: string
  roleName: string | null
}

export function MemberParentCandidateSearch({
  memberId,
  value,
  onChange,
}: {
  memberId: number
  value: ParentCandidate | null
  onChange: (member: ParentCandidate | null) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ParentCandidate[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(true)
      const params = new URLSearchParams()
      if (query.trim()) {
        params.set('q', query.trim())
      }
      void fetch(`/members/${memberId}/parent-candidates.json?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      })
        .then((response) => (response.ok ? response.json() : []))
        .then((payload: ParentCandidate[]) => setResults(Array.isArray(payload) ? payload : []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [memberId, query])

  return (
    <div className="profile-form__group">
      <label className="profile-form__label" htmlFor="member-parent-search">
        New parent
      </label>
      {value ? (
        <p>
          {value.fullName ?? value.email}
          {value.roleName ? ` · ${value.roleName}` : ''}{' '}
          <button
            type="button"
            className="dash-btn dash-btn--xs dash-btn--secondary"
            onClick={() => onChange(null)}
          >
            Change
          </button>
        </p>
      ) : (
        <>
          <input
            id="member-parent-search"
            className="profile-form__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email, or mobile"
          />
          {loading ? <p className="travel-note">Searching…</p> : null}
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
