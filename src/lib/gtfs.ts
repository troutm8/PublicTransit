import type { Stop } from '../types'

/**
 * Loads the static stop catalog produced by `npm run build:gtfs`
 * (writes public/stops.json). Fetched once and cached for the session.
 */
let cache: Promise<Stop[]> | null = null

export function loadStops(): Promise<Stop[]> {
  if (!cache) {
    cache = fetch('/stops.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error(
            'stops.json not found — run `npm run build:gtfs` to generate the stop catalog.',
          )
        }
        return res.json() as Promise<Stop[]>
      })
      .catch((err) => {
        // Reset the cache so a later retry can succeed.
        cache = null
        throw err
      })
  }
  return cache
}
