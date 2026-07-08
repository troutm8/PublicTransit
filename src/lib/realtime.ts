import type { Departure, OperatorId } from '../types'

/**
 * Fetch live departures for a stop from our serverless proxy
 * (functions/api/departures.ts), which talks to the 511 realtime API
 * server-side so the token never reaches the browser.
 */
export async function fetchDepartures(
  operator: OperatorId,
  stopCode: string,
  signal?: AbortSignal,
): Promise<Departure[]> {
  const params = new URLSearchParams({ operator, stop: stopCode })
  const res = await fetch(`/api/departures?${params}`, { signal })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Departures request failed (${res.status}): ${body}`)
  }
  const data = (await res.json()) as { departures: Departure[] }
  return withMinutes(data.departures)
}

/** Recompute the minutes-until field against the current clock. */
function withMinutes(departures: Departure[]): Departure[] {
  const now = Date.now()
  return departures
    .map((d) => {
      const target = d.expected ?? d.scheduled
      const minutes = target
        ? Math.round((new Date(target).getTime() - now) / 60_000)
        : null
      return { ...d, minutes }
    })
    .filter((d) => d.minutes === null || d.minutes >= -1)
    .sort((a, b) => (a.minutes ?? 1e9) - (b.minutes ?? 1e9))
}
