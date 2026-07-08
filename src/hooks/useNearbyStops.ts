import { useEffect, useState } from 'react'
import type { OperatorId, StopWithDistance } from '../types'
import { loadStops } from '../lib/gtfs'
import { getCurrentPosition, nearestStops } from '../lib/geo'

interface State {
  stops: StopWithDistance[]
  center: { lat: number; lon: number } | null
  loading: boolean
  error: string | null
}

/**
 * Resolves the user's location, then returns the nearest stops, optionally
 * filtered to a set of operators.
 */
export function useNearbyStops(operators: Set<OperatorId>): State {
  const [state, setState] = useState<State>({
    stops: [],
    center: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [allStops, pos] = await Promise.all([
          loadStops(),
          getCurrentPosition(),
        ])
        if (cancelled) return
        const { latitude: lat, longitude: lon } = pos.coords
        const filtered = allStops.filter((s) => operators.has(s.operator))
        setState({
          stops: nearestStops(filtered, lat, lon, 15),
          center: { lat, lon },
          loading: false,
          error: null,
        })
      } catch (err) {
        if (cancelled) return
        setState((s) => ({
          ...s,
          loading: false,
          error: err instanceof Error ? err.message : String(err),
        }))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [operators])

  return state
}
