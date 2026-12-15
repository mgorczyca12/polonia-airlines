import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { offerKeys } from '#/entities/offer'
import type { FlightReturn } from '#/features/flight-search'
import { createOffer } from '#/shared/api'

interface OfferRequest {
  flightId: number
  productIds: string[]
  flightReturn: FlightReturn
}

/** Creates the authoritative priced offer, then opens it for passenger details. */
export function useContinueToBooking() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: ({ flightId, productIds }: OfferRequest) =>
      createOffer(flightId, productIds),
    onSuccess: async (offer, request) => {
      queryClient.setQueryData(offerKeys.detail(offer.id), offer)
      await navigate({
        to: '/booking',
        search: { offer: offer.id },
        state: (previous) => ({
          ...previous,
          flightReturn: request.flightReturn,
        }),
      })
    },
  })
}
