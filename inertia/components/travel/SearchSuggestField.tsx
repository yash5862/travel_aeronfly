import { useEffect, useId, useRef, useState } from 'react'

export type SearchSuggestion = {
  value: string
  title: string
  subtitle: string
  badge?: string
  meta?: Record<string, string>
}

type Props = {
  name?: string
  label: string
  placeholder: string
  required?: boolean
  disabled?: boolean
  minChars?: number
  emptyText?: string
  initialValue?: string
  initialLabel?: string
  autoCommit?: (query: string) => string | null
  loadSuggestions: (query: string) => Promise<SearchSuggestion[]>
  onSelect?: (suggestion: SearchSuggestion | null) => void
}

export default function SearchSuggestField({
  name,
  label,
  placeholder,
  required = false,
  disabled = false,
  minChars = 1,
  emptyText = 'No matches',
  initialValue = '',
  initialLabel = '',
  autoCommit,
  loadSuggestions,
  onSelect,
}: Props) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState(initialLabel || initialValue)
  const [selected, setSelected] = useState(initialValue)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [lookupError, setLookupError] = useState('')

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  useEffect(() => {
    if (!open) {
      return
    }
    const handle = window.setTimeout(() => {
      const needle = query.trim()
      if (needle.length < minChars && needle.length > 0) {
        setSuggestions([])
        setLookupError('')
        return
      }
      setLoading(true)
      void loadSuggestions(needle)
        .then((rows) => {
          setSuggestions(rows)
          setLookupError('')
          setActiveIndex(0)
        })
        .catch((error: unknown) => {
          setSuggestions([])
          setLookupError(error instanceof Error ? error.message : 'Suggestion lookup failed.')
        })
        .finally(() => setLoading(false))
    }, 180)
    return () => window.clearTimeout(handle)
  }, [loadSuggestions, minChars, open, query])

  function choose(suggestion: SearchSuggestion) {
    setSelected(suggestion.value)
    setQuery(`${suggestion.title}${suggestion.badge ? ` (${suggestion.badge})` : ''}`)
    setOpen(false)
    onSelect?.(suggestion)
  }

  return (
    <div className="booking-suggest" ref={rootRef}>
      <label className="booking-suggest__label" htmlFor={`${listId}-input`}>
        {label}
      </label>
      {name ? <input type="hidden" name={name} value={selected} /> : null}
      <input
        id={`${listId}-input`}
        className="booking-suggest__input"
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        disabled={disabled}
        required={required && !selected}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          const next = event.target.value
          const committed = autoCommit?.(next) ?? ''
          setQuery(next)
          setSelected(committed)
          onSelect?.(
            committed
              ? { value: committed, title: next.trim(), subtitle: '', badge: committed }
              : null
          )
          setOpen(true)
        }}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'Enter')) {
            setOpen(true)
            return
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setActiveIndex((index) => Math.min(index + 1, Math.max(suggestions.length - 1, 0)))
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex((index) => Math.max(index - 1, 0))
          }
          if (event.key === 'Enter' && suggestions[activeIndex]) {
            event.preventDefault()
            choose(suggestions[activeIndex])
          }
          if (event.key === 'Escape') {
            setOpen(false)
          }
        }}
      />
      {selected ? <span className="booking-suggest__code">{selected}</span> : null}
      {open ? (
        <ul className="booking-suggest__list" id={listId} role="listbox">
          {loading ? <li className="booking-suggest__empty">Searching…</li> : null}
          {!loading && suggestions.length === 0 ? (
            <li className="booking-suggest__empty">
              {query.trim().length > 0 && query.trim().length < minChars
                ? `Type at least ${minChars} characters`
                : lookupError || emptyText}
            </li>
          ) : null}
          {!loading
            ? suggestions.map((suggestion, index) => (
                <li key={`${suggestion.value}-${suggestion.title}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`booking-suggest__option${index === activeIndex ? ' is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => choose(suggestion)}
                  >
                    <span>
                      <strong>{suggestion.title}</strong>
                      <small>{suggestion.subtitle}</small>
                    </span>
                    {suggestion.badge ? <em>{suggestion.badge}</em> : null}
                  </button>
                </li>
              ))
            : null}
        </ul>
      ) : null}
    </div>
  )
}
