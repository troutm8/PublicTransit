import type { Stop } from '../types'
import { operatorColor, operatorName } from '../lib/operators'
import { useDepartures } from '../hooks/useDepartures'

function minutesLabel(minutes: number | null): string {
  if (minutes === null) return '—'
  if (minutes <= 0) return 'Now'
  return `${minutes} min`
}

export function Departures({ stop }: { stop: Stop | null }) {
  const { departures, loading, error, updatedAt } = useDepartures(stop)

  if (!stop) {
    return (
      <div className="departures empty">
        <p>Select a nearby stop to see live departures.</p>
      </div>
    )
  }

  return (
    <div className="departures">
      <header>
        <span
          className="op-badge"
          style={{ background: operatorColor(stop.operator) }}
        >
          {operatorName(stop.operator)}
        </span>
        <h2>{stop.name}</h2>
        {updatedAt && (
          <time>updated {new Date(updatedAt).toLocaleTimeString()}</time>
        )}
      </header>

      {loading && departures.length === 0 && <p className="hint">Loading…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && departures.length === 0 && (
        <p className="hint">No upcoming departures.</p>
      )}

      <ul>
        {departures.map((d, i) => (
          <li key={`${d.line}-${d.destination}-${i}`}>
            <span className="line" style={{ borderColor: operatorColor(d.operator) }}>
              {d.line}
            </span>
            <span className="destination">{d.destination}</span>
            <span className={`eta${d.minutes !== null && d.minutes <= 2 ? ' soon' : ''}`}>
              {minutesLabel(d.minutes)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
