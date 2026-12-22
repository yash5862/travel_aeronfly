import type { SearchSuggestion } from '~/components/travel/SearchSuggestField'

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null
    throw new Error(body?.message || 'Suggestion lookup failed.')
  }
  return (await response.json()) as T
}

export async function loadAirportSuggestions(query: string): Promise<SearchSuggestion[]> {
  const params = new URLSearchParams()
  if (query) {
    params.set('q', query)
  }
  const data = await readJson<{
    airports: { iata: string; city: string; name: string; country: string }[]
  }>(`/flights/airports.json?${params.toString()}`)
  return data.airports.map((airport) => ({
    value: airport.iata,
    title: airport.city,
    subtitle: `${airport.name}, ${airport.country}`,
    badge: airport.iata,
  }))
}

export async function loadHotelSuggestions(query: string): Promise<SearchSuggestion[]> {
  if (query.trim().length < 2) {
    return []
  }
  const params = new URLSearchParams({ q: query.trim() })
  const data = await readJson<{
    locations: { id: string; type: string; name: string; code: string }[]
  }>(`/hotels/locations.json?${params.toString()}`)
  return data.locations.map((location) => ({
    value: location.id,
    title: location.name || location.code || location.id,
    subtitle: `${location.type}${location.code ? ` · ${location.code}` : ''}`,
    badge: location.id,
    meta: {
      type: location.type,
      name: location.name,
      code: location.code,
    },
  }))
}

export async function loadBusCitySuggestions(query: string): Promise<SearchSuggestion[]> {
  const params = new URLSearchParams()
  if (query) {
    params.set('q', query)
  }
  const data = await readJson<{
    cities: { id: string; name: string; hint: string }[]
  }>(`/buses/cities.json?${params.toString()}`)
  return data.cities.map((city) => ({
    value: city.id,
    title: city.name,
    subtitle: city.hint,
    badge: city.id,
  }))
}

export function commitIata(query: string) {
  const code = query.trim().toUpperCase()
  return /^[A-Z]{3}$/.test(code) ? code : null
}

export function commitBusCityId(query: string) {
  const id = query.trim()
  return /^\d+$/.test(id) ? id : null
}
