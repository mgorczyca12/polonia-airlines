import { parseLiveSearchParams, resolveTravellers } from './search-params'
import type { FlightSearchParams } from './search-params'

export interface FlightReturn {
  search: FlightSearchParams & { page?: number }
  flightId: number
  productIds: string[]
}

export function readFlightReturn(value: unknown): FlightReturn | null {
  if (!value || typeof value !== 'object') {
    return null
  }

  const record = Object.fromEntries(Object.entries(value))
  if (!record.search || typeof record.search !== 'object') {
    return null
  }

  const rawSearch = Object.fromEntries(Object.entries(record.search))
  const search = parseLiveSearchParams(rawSearch)
  const page = rawSearch.page
  const travellers = resolveTravellers(search)

  if (
    search.unsupported ||
    !search.from ||
    !search.to ||
    !search.departure ||
    (page !== undefined &&
      (typeof page !== 'number' ||
        !Number.isInteger(page) ||
        page < 2 ||
        page > 1000)) ||
    typeof record.flightId !== 'number' ||
    !Number.isSafeInteger(record.flightId) ||
    record.flightId < 1 ||
    !Array.isArray(record.productIds) ||
    record.productIds.length !== travellers.adult + travellers.child ||
    !record.productIds.every(
      (id: unknown) => typeof id === 'string' && id.length > 0,
    )
  ) {
    return null
  }

  return {
    search: { ...search, ...(page !== undefined ? { page } : {}) },
    flightId: record.flightId,
    productIds: record.productIds,
  }
}

export function sameFlightSearch(
  first: FlightReturn['search'],
  second: FlightReturn['search'],
): boolean {
  return (
    first.from === second.from &&
    first.to === second.to &&
    first.departure === second.departure &&
    first.return === second.return &&
    first.tripType === second.tripType &&
    first.adults === second.adults &&
    first.children === second.children &&
    first.infants === second.infants &&
    first.cabin === second.cabin &&
    first.page === second.page
  )
}
