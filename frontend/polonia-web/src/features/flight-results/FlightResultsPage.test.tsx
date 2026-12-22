// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { createOffer, getFares, searchFlights } from '#/shared/api'
import type * as ApiModule from '#/shared/api'
import type { FlightFareResponse } from '#/shared/api'
import { renderWithProviders, stubMatchMedia } from '#/shared/testing/render'
import { FlightResultsPage } from './ui/FlightResultsPage'

const navigate = vi.fn()
let historyState: Record<string, unknown> = {}

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children?: ReactNode; to?: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => navigate,
  useRouterState: () => historyState,
}))

vi.mock('#/shared/api', async () => {
  const actual = await vi.importActual<typeof ApiModule>('#/shared/api')
  return {
    ...actual,
    createOffer: vi.fn(),
    getFares: vi.fn(),
    searchFlights: vi.fn(),
  }
})

const OFFER_ID = '22222222-2222-2222-2222-222222222222'

function fare(productId: string, brand: string, amount: number) {
  return {
    flightId: '7',
    productId,
    productCode: brand.toUpperCase(),
    productVersion: 1,
    cabinId: '1',
    cabinClass: 'Economy',
    brand,
    amount,
    currency: 'USD',
    baggage: {
      includedPieces: 1,
      maxWeightPerPieceKg: 23,
      maxExtraPieces: 1,
      extraPiecePrice: 50,
    },
  } satisfies FlightFareResponse
}

const search = { from: 'ORD', to: 'KRK', departure: '2026-12-01', adults: 2 }

function renderPage() {
  return renderWithProviders(
    <FlightResultsPage search={search} onSearchChange={vi.fn()} />,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  historyState = {}
  stubMatchMedia()
  vi.mocked(searchFlights).mockResolvedValue([
    {
      id: 7,
      flightNumber: 'PA101',
      departureAirport: 'ORD',
      arrivalAirport: 'KRK',
      departureTime: '2026-12-01T21:30:00+00:00',
      arrivalTime: '2026-12-02T08:05:00+00:00',
    },
  ])
  vi.mocked(getFares).mockResolvedValue([
    fare('11111111-1111-1111-1111-111111111111', 'Light', 420),
    fare('33333333-3333-3333-3333-333333333333', 'Flex', 610),
  ])
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('flight results', () => {
  it('lets keyboard users focus the cabin scrolling region', async () => {
    renderPage()

    const cabin = await screen.findByRole('group', { name: 'Cabin' })
    cabin.focus()
    expect(document.activeElement).toBe(cabin)
  })

  it('expands benefit details on every fare card for the selected cabin', async () => {
    renderPage()

    const details = await screen.findByRole('button', {
      name: 'Details for all Economy fares',
    })
    const fareCards = screen.getByRole('group', { name: 'Economy fares' })
    expect(details.getAttribute('aria-expanded')).toBe('false')
    expect(
      within(fareCards).getAllByText('1 checked bag, up to 23 kg each'),
    ).toHaveLength(2)

    fireEvent.click(details)

    expect(details.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByText('Checked bags')).toHaveLength(2)
    expect(screen.getAllByText('Weight per bag')).toHaveLength(2)
  })

  it('compares fares from all cabins in a closable modal', async () => {
    vi.mocked(getFares).mockResolvedValue([
      fare('11111111-1111-1111-1111-111111111111', 'Light', 420),
      {
        ...fare('33333333-3333-3333-3333-333333333333', 'Business', 900),
        cabinId: '2',
        cabinClass: 'Business',
      },
    ])
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Select fare' }))
    fireEvent.click(screen.getByRole('button', { name: 'Compare all fares' }))

    const dialog = await screen.findByRole('dialog', {
      name: 'Compare all fares',
    })
    expect(
      within(dialog).getByRole('columnheader', { name: /Light/ }).textContent,
    ).toContain('Selected')
    expect(
      within(dialog).getByRole('columnheader', { name: /Business/ }),
    ).toBeDefined()
    expect(
      within(dialog).getByRole('region', { name: /Baggage table/ }),
    ).toBeDefined()

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Close fare comparison' }),
    )
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Compare all fares' }),
      ).toBeNull()
    })
  })

  it('prices a fare for every traveller before creating an offer and opening it', async () => {
    vi.mocked(createOffer).mockResolvedValue({
      id: OFFER_ID,
      expiresAt: '2026-12-01T00:15:00+00:00',
      currency: 'USD',
      totalAmount: 840,
      fares: [],
    })
    renderPage()

    expect(await screen.findByText('PA101')).toBeDefined()
    const continueButton = screen.getByRole('button', {
      name: 'Add Passengers',
    })
    expect(continueButton.hasAttribute('disabled')).toBe(true)

    fireEvent.click(screen.getAllByRole('button', { name: 'Select fare' })[0])

    expect(screen.getByText('$840.00')).toBeDefined()
    fireEvent.click(continueButton)

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: '/booking',
        search: { offer: OFFER_ID },
        state: expect.any(Function),
      }),
    )
    const navigation = navigate.mock.calls[0][0]
    expect(navigation.state({})).toEqual({
      flightReturn: {
        search,
        flightId: 7,
        productIds: [
          '11111111-1111-1111-1111-111111111111',
          '11111111-1111-1111-1111-111111111111',
        ],
      },
    })
    expect(createOffer).toHaveBeenCalledWith(7, [
      '11111111-1111-1111-1111-111111111111',
      '11111111-1111-1111-1111-111111111111',
    ])
  })

  it('restores a previously selected fare for the same search', async () => {
    historyState = {
      flightReturn: {
        search,
        flightId: 7,
        productIds: [
          '11111111-1111-1111-1111-111111111111',
          '11111111-1111-1111-1111-111111111111',
        ],
      },
    }
    renderPage()

    expect(
      await screen.findByRole('button', { name: 'Selected' }),
    ).toBeDefined()
    expect(screen.getByText('$840.00')).toBeDefined()
    expect(
      screen
        .getByRole('button', { name: 'Add Passengers' })
        .hasAttribute('disabled'),
    ).toBe(false)
  })

  it('does not allow a restored fare that is no longer available', async () => {
    historyState = {
      flightReturn: {
        search,
        flightId: 7,
        productIds: ['unavailable', 'unavailable'],
      },
    }
    renderPage()

    expect(
      await screen.findByText(
        /previously selected flight or fare is no longer available/,
      ),
    ).toBeDefined()
    expect(
      screen
        .getByRole('button', { name: 'Add Passengers' })
        .hasAttribute('disabled'),
    ).toBe(true)
    expect(createOffer).not.toHaveBeenCalled()
  })

  it('restores different fares for individual passengers', async () => {
    historyState = {
      flightReturn: {
        search,
        flightId: 7,
        productIds: [
          '11111111-1111-1111-1111-111111111111',
          '33333333-3333-3333-3333-333333333333',
        ],
      },
    }
    renderPage()

    expect(await screen.findByText('$1,030.00')).toBeDefined()
    expect(screen.getByText('Mixed fares', { exact: false })).toBeDefined()
    expect(
      screen.getByRole<HTMLInputElement>('checkbox', {
        name: 'Use the same fare for all passengers',
      }).checked,
    ).toBe(false)
  })

  it('does not restore a selection from a different search', async () => {
    historyState = {
      flightReturn: {
        search: { ...search, departure: '2026-12-02' },
        flightId: 7,
        productIds: ['previous', 'previous'],
      },
    }
    renderPage()

    expect(await screen.findByText('PA101')).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Selected' })).toBeNull()
    expect(
      screen
        .getByRole('button', { name: 'Add Passengers' })
        .hasAttribute('disabled'),
    ).toBe(true)
  })

  it('shows an explicit empty state rather than sample flights', async () => {
    vi.mocked(searchFlights).mockResolvedValue([])
    renderPage()

    expect(
      await screen.findByText(/No scheduled flights match this search/),
    ).toBeDefined()
    expect(getFares).not.toHaveBeenCalled()
  })

  it('reports a failed search with a retry instead of an empty result', async () => {
    vi.mocked(searchFlights).mockRejectedValue(new Error('Backend unavailable'))
    renderPage()

    expect(await screen.findByText('Backend unavailable')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Retry search' })).toBeDefined()
    expect(screen.queryByText(/No scheduled flights/)).toBeNull()
  })
})
