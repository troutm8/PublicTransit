import type { StopWithDistance } from '../types'
import { operatorColor, operatorName } from '../lib/operators'
import { formatDistance } from '../lib/geo'

interface Props {
  stops: StopWithDistance[]
  selectedId: string | null
  onSelect: (stop: StopWithDistance) => void
}

export function StopList({ stops, selectedId, onSelect }: Props) {
  return (
    <ul className="stop-list">
      {stops.map((stop) => (
        <li key={stop.id}>
          <button
            className={stop.id === selectedId ? 'selected' : ''}
            onClick={() => onSelect(stop)}
          >
            <span
              className="op-dot"
              style={{ background: operatorColor(stop.operator) }}
              title={operatorName(stop.operator)}
            />
            <span className="stop-name">{stop.name}</span>
            <span className="stop-distance">{formatDistance(stop.distance)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
