import { describe, expect, it } from 'vitest'
import { isFare, isFlight, isOffer, isReservation } from '#/shared/api/guards'
import { callMockUpstream } from './mock-upstream.server'

async function callMock(
  service: 'flight' | 'booking',
  path: string,
  method: 'GET' | 'POST' = 'GET',
  body?: unknown,
) {
  return callMockUpstream({
    service,
    path,
    request: new Request(`http://localhost${path}`, { method }),
    body,
  })
}

describe('mock upstream', () => {
  it('supports the flight-to-reservation demo workflow and idempotent retries', async () => {
    const search = await callMock(
      'flight',
      '/api/Flight/flights?DepartureAirport=ORD&ArrivalAirport=KRK&DepartureDate=2030-07-14&Page=1&PageSize=20',
    )

    expect(search.status).toBe(200)
    if (!Array.isArray(search.data) || !search.data.every(isFlight)) {
      throw new Error('Expected demo flights.')
    }

    const flight = search.data.at(0)
    if (!flight) {
      throw new Error('Expected at least one demo flight.')
    }
    expect(flight.departureAirport).toBe('ORD')
    expect(flight.arrivalAirport).toBe('KRK')

    const faresResponse = await callMock(
      'booking',
      `/api/booking/fares?Currency=USD&FlightIds=${flight.id}`,
    )

    expect(faresResponse.status).toBe(200)
    if (
      !Array.isArray(faresResponse.data) ||
      !faresResponse.data.every(isFare)
    ) {
      throw new Error('Expected demo fares.')
    }
    expect(faresResponse.data.length).toBeGreaterThan(6)
    expect(
      faresResponse.data.filter((fare) => fare.cabinClass === 'Economy').length,
    ).toBeGreaterThan(3)
    expect(
      new Set(faresResponse.data.map((fare) => fare.cabinClass)).size,
    ).toBeGreaterThan(2)

    const secondFlight = search.data.at(1)
    if (!secondFlight) {
      throw new Error('Expected a second demo flight.')
    }
    const secondFlightFares = await callMock(
      'booking',
      `/api/booking/fares?Currency=USD&FlightIds=${secondFlight.id}`,
    )
    if (
      !Array.isArray(secondFlightFares.data) ||
      !secondFlightFares.data.every(isFare)
    ) {
      throw new Error('Expected demo fares for the second flight.')
    }
    expect(secondFlightFares.data.length).toBeLessThan(
      faresResponse.data.length,
    )

    const fare = faresResponse.data.at(0)
    if (!fare) {
      throw new Error('Expected at least one demo fare.')
    }

    const checkout = await callMock(
      'booking',
      '/api/booking/checkouts',
      'POST',
      {},
    )
    expect(checkout.status).toBe(200)

    const offerResponse = await callMock(
      'booking',
      '/api/booking/offers',
      'POST',
      {
        currency: 'USD',
        passengerCount: 1,
        selections: [
          {
            flightId: String(flight.id),
            productId: fare.productId,
            passengerIndex: 0,
          },
        ],
      },
    )

    expect(offerResponse.status).toBe(200)
    if (!isOffer(offerResponse.data)) {
      throw new Error('Expected a demo offer.')
    }

    const storedOffer = await callMock(
      'booking',
      `/api/booking/offers/${offerResponse.data.id}`,
    )
    expect(storedOffer.status).toBe(200)
    if (!isOffer(storedOffer.data)) {
      throw new Error('Expected the stored demo offer.')
    }

    const reservationBody = {
      offerId: offerResponse.data.id,
      requestId: `web-${offerResponse.data.id}`,
      contactName: 'Demo Passenger',
      contactEmail: 'demo@example.test',
      passengers: [
        {
          firstName: 'Demo',
          lastName: 'Passenger',
          dateOfBirth: '1990-01-01',
        },
      ],
    }
    const reservationResponse = await callMock(
      'booking',
      '/api/booking/reservations',
      'POST',
      reservationBody,
    )

    expect(reservationResponse.status).toBe(200)
    if (!isReservation(reservationResponse.data)) {
      throw new Error('Expected a confirmed demo reservation.')
    }
    expect(reservationResponse.data.workflowStatus).toBe('Completed')
    expect(reservationResponse.data.status).toBe('Reserved')

    const retryResponse = await callMock(
      'booking',
      '/api/booking/reservations',
      'POST',
      reservationBody,
    )
    expect(retryResponse.status).toBe(200)
    if (!isReservation(retryResponse.data)) {
      throw new Error('Expected the original demo reservation.')
    }
    expect(retryResponse.data.id).toBe(reservationResponse.data.id)

    const conflictingRetry = await callMock(
      'booking',
      '/api/booking/reservations',
      'POST',
      {
        ...reservationBody,
        contactName: 'Changed Demo Passenger',
      },
    )
    expect(conflictingRetry.status).toBe(409)

    const lookup = await callMock(
      'booking',
      `/api/booking/reservations/by-request/${reservationBody.requestId}`,
    )
    expect(lookup.status).toBe(200)
    if (!isReservation(lookup.data)) {
      throw new Error('Expected the stored demo reservation.')
    }
    expect(lookup.data.id).toBe(reservationResponse.data.id)

    const flightLookup = await callMock(
      'flight',
      `/api/Flight/flight/${flight.id}`,
    )
    expect(flightLookup.data).toEqual(flight)
  })
})
