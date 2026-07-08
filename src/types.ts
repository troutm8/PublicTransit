/** 511 operator id, e.g. "CT" for Caltrain. */
export type OperatorId = 'CT' | 'BA' | 'SC' | 'SF'

export interface Operator {
  id: OperatorId
  name: string
  color: string
}

/** A transit stop, as emitted by scripts/build-gtfs.ts into public/stops.json. */
export interface Stop {
  /** Prefixed to stay unique across operators, e.g. "CT:70012". */
  id: string
  /** Original GTFS stop_id / stop_code used by the 511 realtime API. */
  code: string
  name: string
  lat: number
  lon: number
  operator: OperatorId
}

/** A single upcoming departure from a stop, normalized from 511 realtime. */
export interface Departure {
  operator: OperatorId
  /** Public-facing line/route name, e.g. "Red", "Bullet", "22". */
  line: string
  /** Trip headsign / destination, e.g. "San Francisco". */
  destination: string
  /** ISO timestamp of the expected (realtime) departure, or null if unknown. */
  expected: string | null
  /** ISO timestamp of the originally scheduled departure. */
  scheduled: string | null
  /** Minutes until expected departure (computed client-side). */
  minutes: number | null
}

export interface StopWithDistance extends Stop {
  /** Meters from the user's location. */
  distance: number
}
