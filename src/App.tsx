import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { OperatorId, StopWithDistance } from './types'
import { OPERATORS, OPERATOR_IDS } from './lib/operators'
import { useNearbyStops } from './hooks/useNearbyStops'
import { Map } from './components/Map'
import { StopList } from './components/StopList'
import { Departures } from './components/Departures'

export default function App() {
  const [enabled, setEnabled] = useState<Set<OperatorId>>(
    () => new Set(OPERATOR_IDS),
  )
  const [selected, setSelected] = useState<StopWithDistance | null>(null)

  // Stable identity so useNearbyStops only re-runs when the set changes.
  const operators = useMemo(() => new Set(enabled), [enabled])
  const { stops, center, loading, error } = useNearbyStops(operators)

  const toggle = (id: OperatorId) => {
    setEnabled((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Bay Area Transit</h1>
        <div className="op-filters">
          {OPERATOR_IDS.map((id) => (
            <button
              key={id}
              className={enabled.has(id) ? 'on' : 'off'}
              style={{ '--op-color': OPERATORS[id].color } as CSSProperties}
              onClick={() => toggle(id)}
            >
              {OPERATORS[id].name}
            </button>
          ))}
        </div>
      </header>

      <main className="app-main">
        <section className="map-pane">
          <Map
            center={center}
            stops={stops}
            selectedId={selected?.id ?? null}
            onSelect={setSelected}
          />
        </section>

        <aside className="side-pane">
          {loading && <p className="hint">Finding stops near you…</p>}
          {error && <p className="error">{error}</p>}
          {!loading && !error && (
            <>
              <h2 className="side-heading">Nearby stops</h2>
              <StopList
                stops={stops}
                selectedId={selected?.id ?? null}
                onSelect={setSelected}
              />
            </>
          )}
          <Departures stop={selected} />
        </aside>
      </main>
    </div>
  )
}
