import type { Operator, OperatorId } from '../types'

/**
 * The four Bay Area operators this app tracks. IDs match the 511 Open Data
 * API operator codes (used for both the GTFS static feed and realtime).
 */
export const OPERATORS: Record<OperatorId, Operator> = {
  CT: { id: 'CT', name: 'Caltrain', color: '#e31837' },
  BA: { id: 'BA', name: 'BART', color: '#0099d8' },
  SC: { id: 'SC', name: 'VTA', color: '#137a3f' },
  SF: { id: 'SF', name: 'Muni', color: '#c8102e' },
}

export const OPERATOR_IDS = Object.keys(OPERATORS) as OperatorId[]

export function operatorName(id: OperatorId): string {
  return OPERATORS[id]?.name ?? id
}

export function operatorColor(id: OperatorId): string {
  return OPERATORS[id]?.color ?? '#666'
}
