import { randomUUID } from 'node:crypto'
import type {
  FareSnapshot,
  FlightFareResponse,
  FlightResponse,
  OfferResponse,
  ReservationResponse,
} from '#/shared/api/contracts'
import { isRecord } from '#/shared/api/guards'
import { webReservationRequestId } from '#/shared/lib/identifiers'

type MockService = 'flight' | 'booking'

interface MockUpstreamRequest {
  service: MockService
  path: string
  request: Request
  body?: unknown
}

interface MockUpstreamResult {
  status: number
  data: unknown
}

interface MockProduct {
  id: string
  productCode: string
  cabinId: string
  cabinClass: string
  brand: string
  amount: number
  flightNumbers: string[]
  baggage: FlightFareResponse['baggage']
}

interface MockOfferSelection {
  flightId: string
  productId: string
  passengerIndex: number
}

interface MockOfferRequest {
  currency: 'USD'
  passengerCount: number
  selections: MockOfferSelection[]
}

interface MockPassenger {
  firstName: string
  lastName: string
  dateOfBirth: string
}

interface MockReservationRequest {
  offerId: string
  requestId: string
  contactName: string
  contactEmail: string
  passengers: MockPassenger[]
}

const MOCK_GUEST_TOKEN = 'a'.repeat(64)
const MOCK_PRODUCTS: MockProduct[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    productCode: 'LIGHT',
    cabinId: 'mock-economy',
    cabinClass: 'Economy',
    brand: 'Light',
    amount: 149,
    flightNumbers: ['PA101', 'PA205', 'PA309'],
    baggage: {
      includedPieces: 1,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 1,
      extraPiecePrice: 55,
    },
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    productCode: 'STANDARD',
    cabinId: 'mock-economy',
    cabinClass: 'Economy',
    brand: 'Standard',
    amount: 219,
    flightNumbers: ['PA101', 'PA205', 'PA309'],
    baggage: {
      includedPieces: 1,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 2,
      extraPiecePrice: 45,
    },
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    productCode: 'FLEX',
    cabinId: 'mock-economy',
    cabinClass: 'Economy',
    brand: 'Flex',
    amount: 329,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 1,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 2,
      extraPiecePrice: 40,
    },
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    productCode: 'COMFORT',
    cabinId: 'mock-economy',
    cabinClass: 'Economy',
    brand: 'Comfort',
    amount: 399,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 2,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 2,
      extraPiecePrice: 40,
    },
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    productCode: 'PREMIUM_SAVER',
    cabinId: 'mock-premium-economy',
    cabinClass: 'Premium Economy',
    brand: 'Saver',
    amount: 499,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 2,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 2,
      extraPiecePrice: 75,
    },
  },
  {
    id: '66666666-6666-4666-8666-666666666666',
    productCode: 'PREMIUM_STANDARD',
    cabinId: 'mock-premium-economy',
    cabinClass: 'Premium Economy',
    brand: 'Standard',
    amount: 599,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 2,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 2,
      extraPiecePrice: 65,
    },
  },
  {
    id: '77777777-7777-4777-8777-777777777777',
    productCode: 'PREMIUM_FLEX',
    cabinId: 'mock-premium-economy',
    cabinClass: 'Premium Economy',
    brand: 'Flex',
    amount: 749,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 2,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 2,
      extraPiecePrice: 55,
    },
  },
  {
    id: '88888888-8888-4888-8888-888888888888',
    productCode: 'BUSINESS_SMART',
    cabinId: 'mock-business',
    cabinClass: 'Business',
    brand: 'Smart',
    amount: 899,
    flightNumbers: ['PA101', 'PA205', 'PA309'],
    baggage: {
      includedPieces: 2,
      maxWeightPerPieceKg: 32,
      maxExtraPieces: 2,
      extraPiecePrice: 85,
    },
  },
  {
    id: '99999999-9999-4999-8999-999999999999',
    productCode: 'BUSINESS_FLEX',
    cabinId: 'mock-business',
    cabinClass: 'Business',
    brand: 'Flex',
    amount: 1199,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 2,
      maxWeightPerPieceKg: 32,
      maxExtraPieces: 2,
      extraPiecePrice: 75,
    },
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    productCode: 'BUSINESS_ELITE',
    cabinId: 'mock-business',
    cabinClass: 'Business',
    brand: 'Elite',
    amount: 1499,
    flightNumbers: ['PA101', 'PA309'],
    baggage: {
      includedPieces: 3,
      maxWeightPerPieceKg: 32,
      maxExtraPieces: 2,
      extraPiecePrice: 65,
    },
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    productCode: 'FIRST_STANDARD',
    cabinId: 'mock-first',
    cabinClass: 'First Class',
    brand: 'Standard',
    amount: 2499,
    flightNumbers: ['PA101'],
    baggage: {
      includedPieces: 3,
      maxWeightPerPieceKg: 32,
      maxExtraPieces: 2,
      extraPiecePrice: 125,
    },
  },
  {
    id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    productCode: 'FIRST_FLEX',
    cabinId: 'mock-first',
    cabinClass: 'First Class',
    brand: 'Flex',
    amount: 3299,
    flightNumbers: ['PA101'],
    baggage: {
      includedPieces: 3,
      maxWeightPerPieceKg: 32,
      maxExtraPieces: 2,
      extraPiecePrice: 100,
    },
  },
]

const flightSearches = new Map<string, FlightResponse[]>()
const flightsById = new Map<number, FlightResponse>()
const faresByFlightId = new Map<string, FlightFareResponse[]>()
const offers = new Map<string, OfferResponse>()
const reservations = new Map<number, ReservationResponse>()
const reservationsByRequestId = new Map<
  string,
  { reservation: ReservationResponse; payload: string }
>()

let nextFlightId = 73000
let nextReservationId = 93000

function result(status: number, data: unknown): MockUpstreamResult {
  return { status, data }
}

function problem(status: number, code: string, detail: string) {
  return result(status, { status, code, detail })
}

function notFound(detail: string) {
  return problem(404, 'not_found', detail)
}

function isCalendarDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  )
}

function timestampWithOffset(value: Date): string {
  return value.toISOString().replace(/Z$/, '+00:00')
}

function createFlights(
  departureAirport: string,
  arrivalAirport: string,
  departureDate: string,
): FlightResponse[] {
  const schedules = [
    { flightNumber: 'PA101', hour: 8, minute: 20, durationMinutes: 565 },
    { flightNumber: 'PA205', hour: 13, minute: 45, durationMinutes: 550 },
    { flightNumber: 'PA309', hour: 19, minute: 10, durationMinutes: 575 },
  ]

  return schedules.map((schedule, index) => {
    const departureTime = new Date(`${departureDate}T00:00:00Z`)
    departureTime.setUTCHours(schedule.hour, schedule.minute)
    const arrivalTime = new Date(
      departureTime.getTime() + schedule.durationMinutes * 60_000,
    )
    const flight: FlightResponse = {
      id: nextFlightId++,
      flightNumber: schedule.flightNumber,
      departureTime: timestampWithOffset(departureTime),
      arrivalTime: timestampWithOffset(arrivalTime),
      departureAirport,
      arrivalAirport,
    }

    flightsById.set(flight.id, flight)
    faresByFlightId.set(
      String(flight.id),
      MOCK_PRODUCTS.filter((product) =>
        product.flightNumbers.includes(schedule.flightNumber),
      ).map((product) => ({
        flightId: String(flight.id),
        productId: product.id,
        productCode: product.productCode,
        productVersion: 1,
        cabinId: product.cabinId,
        cabinClass: product.cabinClass,
        brand: product.brand,
        amount: product.amount + index * 25,
        currency: 'USD',
        baggage: product.baggage,
      })),
    )

    return flight
  })
}

function searchFlights(url: URL): MockUpstreamResult {
  const departureAirport = url.searchParams
    .get('DepartureAirport')
    ?.toUpperCase()
  const arrivalAirport = url.searchParams.get('ArrivalAirport')?.toUpperCase()
  const departureDate = url.searchParams.get('DepartureDate')

  if (
    !departureAirport ||
    !arrivalAirport ||
    !/^[A-Z]{3}$/.test(departureAirport) ||
    !/^[A-Z]{3}$/.test(arrivalAirport) ||
    !departureDate ||
    !isCalendarDate(departureDate)
  ) {
    return problem(
      400,
      'invalid_search',
      'Enter a valid route and travel date.',
    )
  }

  if (departureAirport === arrivalAirport) {
    return result(200, [])
  }

  const page = Number(url.searchParams.get('Page') ?? '1')
  const pageSize = Number(url.searchParams.get('PageSize') ?? '20')

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1
  ) {
    return problem(400, 'invalid_paging', 'The requested page is invalid.')
  }

  const searchKey = `${departureAirport}-${arrivalAirport}-${departureDate}`
  let flights = flightSearches.get(searchKey)

  if (!flights) {
    flights = createFlights(departureAirport, arrivalAirport, departureDate)
    flightSearches.set(searchKey, flights)
  }

  const offset = (page - 1) * pageSize
  return result(200, flights.slice(offset, offset + pageSize))
}

function isMockOfferSelection(value: unknown): value is MockOfferSelection {
  return (
    isRecord(value) &&
    typeof value.flightId === 'string' &&
    typeof value.productId === 'string' &&
    typeof value.passengerIndex === 'number' &&
    Number.isInteger(value.passengerIndex)
  )
}

function isMockOfferRequest(value: unknown): value is MockOfferRequest {
  return (
    isRecord(value) &&
    value.currency === 'USD' &&
    typeof value.passengerCount === 'number' &&
    Number.isInteger(value.passengerCount) &&
    Array.isArray(value.selections) &&
    value.selections.every(isMockOfferSelection)
  )
}

function createOffer(body: unknown): MockUpstreamResult {
  if (
    !isMockOfferRequest(body) ||
    body.selections.length !== body.passengerCount
  ) {
    return problem(400, 'invalid_offer', 'Choose one fare for each traveller.')
  }

  const flightIds = new Set(
    body.selections.map((selection) => selection.flightId),
  )
  const passengerIndexes = new Set(
    body.selections.map((selection) => selection.passengerIndex),
  )

  if (
    body.passengerCount < 1 ||
    body.passengerCount > 8 ||
    flightIds.size !== 1 ||
    passengerIndexes.size !== body.passengerCount ||
    body.selections.some(
      (selection) =>
        selection.passengerIndex < 0 ||
        selection.passengerIndex >= body.passengerCount,
    )
  ) {
    return problem(400, 'invalid_offer', 'Choose one fare for each traveller.')
  }

  const faresForFlight = faresByFlightId.get(body.selections[0].flightId)
  const fares: FareSnapshot[] = []

  for (const selection of body.selections) {
    const fare = faresForFlight?.find(
      (candidate) => candidate.productId === selection.productId,
    )

    if (!fare) {
      return problem(400, 'fare_unavailable', 'That demo fare is unavailable.')
    }

    fares.push({ ...fare, passengerIndex: selection.passengerIndex })
  }

  fares.sort((left, right) => left.passengerIndex - right.passengerIndex)
  const offer: OfferResponse = {
    id: randomUUID(),
    expiresAt: timestampWithOffset(new Date(Date.now() + 15 * 60_000)),
    currency: 'USD',
    totalAmount: fares.reduce((total, fare) => total + fare.amount, 0),
    fares,
  }

  offers.set(offer.id, offer)
  return result(200, offer)
}

function isMockPassenger(value: unknown): value is MockPassenger {
  return (
    isRecord(value) &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    typeof value.dateOfBirth === 'string'
  )
}

function isMockReservationRequest(
  value: unknown,
): value is MockReservationRequest {
  return (
    isRecord(value) &&
    typeof value.offerId === 'string' &&
    typeof value.requestId === 'string' &&
    typeof value.contactName === 'string' &&
    typeof value.contactEmail === 'string' &&
    Array.isArray(value.passengers) &&
    value.passengers.every(isMockPassenger)
  )
}

function createReservation(body: unknown): MockUpstreamResult {
  if (!isMockReservationRequest(body)) {
    return problem(
      400,
      'invalid_reservation',
      'Enter passenger and contact details.',
    )
  }

  const offer = offers.get(body.offerId)

  if (
    !offer ||
    body.passengers.length !== offer.fares.length ||
    body.requestId !== webReservationRequestId(body.offerId)
  ) {
    return problem(400, 'invalid_reservation', 'The demo offer is unavailable.')
  }

  const payload = JSON.stringify({
    offerId: body.offerId,
    contactName: body.contactName,
    contactEmail: body.contactEmail,
    passengers: body.passengers,
  })
  const priorRequest = reservationsByRequestId.get(body.requestId)

  if (priorRequest) {
    return priorRequest.payload === payload
      ? result(200, priorRequest.reservation)
      : problem(
          409,
          'idempotency_conflict',
          'This demo offer was already submitted with different details.',
        )
  }

  const id = nextReservationId++
  const reservation: ReservationResponse = {
    id,
    code: `DEMO${id}`,
    status: 'Reserved',
    reservationDate: timestampWithOffset(new Date()),
    currency: offer.currency,
    totalAmount: offer.totalAmount,
    fares: offer.fares,
    workflowId: randomUUID(),
    workflowStatus: 'Completed',
    failureCode: null,
    contactName: body.contactName,
    contactEmail: body.contactEmail,
    passengers: body.passengers.map((passenger, index) => ({
      id: id * 10 + index,
      firstName: passenger.firstName,
      lastName: passenger.lastName,
    })),
  }

  reservations.set(id, reservation)
  reservationsByRequestId.set(body.requestId, { reservation, payload })
  return result(200, reservation)
}

export async function callMockUpstream({
  service,
  path,
  request,
  body,
}: MockUpstreamRequest): Promise<MockUpstreamResult> {
  request.signal.throwIfAborted()
  const url = new URL(path, 'http://mock-upstream.local')

  if (service === 'flight' && request.method === 'GET') {
    if (url.pathname === '/api/Flight/flights') {
      return searchFlights(url)
    }

    const flightMatch = url.pathname.match(/^\/api\/Flight\/flight\/(\d+)$/)

    if (flightMatch) {
      const flight = flightsById.get(Number(flightMatch[1]))
      return flight
        ? result(200, flight)
        : notFound('The demo flight was not found.')
    }
  }

  if (service === 'booking' && request.method === 'GET') {
    if (url.pathname === '/api/booking/fares') {
      const fares = url.searchParams
        .getAll('FlightIds')
        .flatMap((flightId) => faresByFlightId.get(flightId) ?? [])
      return result(200, fares)
    }

    const offerMatch = url.pathname.match(
      /^\/api\/booking\/offers\/([0-9a-f-]{36})$/i,
    )

    if (offerMatch) {
      const offer = offers.get(offerMatch[1])
      return offer
        ? result(200, offer)
        : notFound('The demo offer was not found.')
    }

    const reservationMatch = url.pathname.match(
      /^\/api\/booking\/reservations\/([1-9]\d*)$/,
    )

    if (reservationMatch) {
      const reservation = reservations.get(Number(reservationMatch[1]))
      return reservation
        ? result(200, reservation)
        : notFound('The demo reservation was not found.')
    }

    const requestMatch = url.pathname.match(
      /^\/api\/booking\/reservations\/by-request\/(web-[0-9a-f-]{36})$/i,
    )

    if (requestMatch) {
      const reservation = reservationsByRequestId.get(requestMatch[1])
      return reservation
        ? result(200, reservation.reservation)
        : notFound('No demo reservation exists for this offer.')
    }
  }

  if (
    service === 'booking' &&
    request.method === 'POST' &&
    url.pathname === '/api/booking/checkouts'
  ) {
    return result(200, { guestToken: MOCK_GUEST_TOKEN })
  }

  if (
    service === 'booking' &&
    request.method === 'POST' &&
    url.pathname === '/api/booking/offers'
  ) {
    return createOffer(body)
  }

  if (
    service === 'booking' &&
    request.method === 'POST' &&
    url.pathname === '/api/booking/reservations'
  ) {
    return createReservation(body)
  }

  return notFound('No mock response exists for this request.')
}
