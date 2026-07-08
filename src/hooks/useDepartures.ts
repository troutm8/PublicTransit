import { useEffect, useState } from 'react'
import type { Departure, Stop } from '../types'
import { fetchDepartures } from '../lib/realtime'

const REFRESH_MS = 30_000

interface State {
  departures: Departure[]
  loading: boolean
  error: string | null
  updatedAt: number | null
}

/** Polls live departures for a stop every 30s while it is selected. */
export function useDepartures(stop: Stop | null): State {
  const [state, setState] = useState<State>({
    departures: [],
    loading: false,
    error: null,
    updatedAt: null,
  })

  useEffect(() => {
    if (!stop) {
      setState({ departures: [], loading: false, error: null, updatedAt: null })
      return
    }

    let cancelled = false
    const controller = new AbortController()
    setState((s) => ({ ...s, loading: true, error: null }))

    const load = async () => {
      try {
        const departures = await fetchDepartures(
          stop.operator,
          stop.code,
          controller.signal,
        )
        if (cancelled) return
        setState({
          departures,
          loading: false,
          error: null,
          updatedAt: Date.now(),
        })
      } catch (err) {
        if (cancelled || controller.signal.aborted) return
        setState((s) => ({
          ...s,
          loading: false,
          error: err instanceof Error ? err.message : String(err),
        }))
      }
    }

    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      controller.abort()
      clearInterval(timer)
    }
  }, [stop])

  return state
}
