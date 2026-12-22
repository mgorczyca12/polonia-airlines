import { Button, UnstyledButton } from '@mantine/core'
import { ChevronDown, CircleCheck, Luggage } from 'lucide-react'
import { useId } from 'react'
import { describeCheckedBaggage, describeExtraBaggage } from '#/entities/fare'
import type { CabinFares } from '#/entities/fare'
import { formatMoney } from '#/shared/lib/formatting'
import { FareBaggageComparison } from './FareBaggageComparison'
import styles from './FareOptions.module.scss'

interface FareOptionsProps {
  cabin: CabinFares
  cabins: CabinFares[]
  selectedProductIds: ReadonlySet<string>
  selectedProductId: string | undefined
  selectLabel: string
  /** Other passengers already assigned to each fare, by product ID. */
  assignedLabels: Record<string, string[]>
  reserveAssignmentRow: boolean
  disabled: boolean
  showDetails: boolean
  onToggleDetails: () => void
  onSelect: (productId: string) => void
}

export function FareOptions({
  cabin,
  cabins,
  selectedProductIds,
  selectedProductId,
  selectLabel,
  assignedLabels,
  reserveAssignmentRow,
  disabled,
  showDetails,
  onToggleDetails,
  onSelect,
}: FareOptionsProps) {
  const detailsId = useId()

  return (
    <div className={styles.group}>
      <div className={styles.detailsBar}>
        <FareBaggageComparison
          cabins={cabins}
          selectedProductIds={selectedProductIds}
          triggerClassName={styles.detailsToggle}
        />
        <UnstyledButton
          className={styles.detailsToggle}
          aria-label={`Details for all ${cabin.cabinClass} fares`}
          aria-expanded={showDetails}
          aria-controls={detailsId}
          onClick={onToggleDetails}
        >
          Details
          <ChevronDown
            className={showDetails ? styles.detailsOpen : ''}
            size={16}
            aria-hidden="true"
          />
        </UnstyledButton>
      </div>
      <div
        id={detailsId}
        role="group"
        aria-label={`${cabin.cabinClass} fares`}
        className={styles.options}
      >
        {cabin.fares.map((fare) => {
          const isSelected = fare.productId === selectedProductId
          const assignedTo = assignedLabels[fare.productId] ?? []
          const baggage = fare.baggage

          return (
            <article
              key={fare.productId}
              className={`${styles.fare} ${isSelected ? styles.selected : ''}`}
            >
              <div className={styles.heading}>
                <h4 className={styles.name}>{fare.brand}</h4>
                {isSelected && (
                  <CircleCheck
                    className={styles.selectedIcon}
                    size={19}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div>
                <p className={styles.price}>
                  {formatMoney(fare.amount, fare.currency)}
                </p>
                <p className={styles.priceNote}>per traveller · this flight</p>
                {(assignedTo.length > 0 || reserveAssignmentRow) && (
                  <p className={styles.assigned}>
                    {assignedTo.length > 0
                      ? `Chosen by ${assignedTo.join(', ')}`
                      : '\u00A0'}
                  </p>
                )}
              </div>

              <span className={styles.divider} aria-hidden="true" />

              {showDetails ? (
                <dl className={styles.details}>
                  <div className={styles.detailRow}>
                    <dt>Checked bags</dt>
                    <dd>
                      {baggage.includedPieces === 0
                        ? 'None included'
                        : `${baggage.includedPieces} ${baggage.includedPieces === 1 ? 'bag' : 'bags'} included`}
                    </dd>
                  </div>
                  <div className={styles.detailRow}>
                    <dt>Weight per bag</dt>
                    <dd>
                      {baggage.includedPieces === 0
                        ? 'Not included'
                        : `Up to ${baggage.maxWeightPerPieceKg} kg`}
                    </dd>
                  </div>
                  <div className={styles.detailRow}>
                    <dt>Extra bags</dt>
                    <dd>
                      {baggage.maxExtraPieces === 0
                        ? 'None available'
                        : `Up to ${baggage.maxExtraPieces} extra`}
                    </dd>
                  </div>
                  {baggage.maxExtraPieces > 0 && (
                    <div className={styles.detailRow}>
                      <dt>Extra bag fee</dt>
                      <dd>
                        {formatMoney(baggage.extraPiecePrice, fare.currency)}{' '}
                        each
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <ul className={styles.allowances}>
                  <li className={styles.allowance}>
                    <Luggage
                      className={styles.allowanceIcon}
                      size={15}
                      aria-hidden="true"
                    />
                    <span>{describeCheckedBaggage(baggage)}</span>
                  </li>
                  <li className={styles.allowance}>
                    <Luggage
                      className={styles.allowanceIcon}
                      size={15}
                      aria-hidden="true"
                    />
                    <span>{describeExtraBaggage(baggage, fare.currency)}</span>
                  </li>
                </ul>
              )}

              <Button
                className={styles.selectButton}
                variant={isSelected ? 'filled' : 'default'}
                fullWidth
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() => onSelect(fare.productId)}
              >
                {isSelected ? 'Selected' : selectLabel}
              </Button>
            </article>
          )
        })}
      </div>
    </div>
  )
}
