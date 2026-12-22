import { Modal, UnstyledButton } from '@mantine/core'
import { useState } from 'react'
import { describeCheckedBaggage, describeExtraBaggage } from '#/entities/fare'
import type { CabinFares, Fare } from '#/entities/fare'
import { formatMoney } from '#/shared/lib/formatting'
import styles from './FareBaggageComparison.module.scss'

interface FareBaggageComparisonProps {
  cabins: CabinFares[]
  selectedProductIds: ReadonlySet<string>
  triggerClassName: string
}

const BAGGAGE_ROWS: Array<{ label: string; describe: (fare: Fare) => string }> =
  [
    {
      label: 'Checked baggage',
      describe: (fare) => describeCheckedBaggage(fare.baggage),
    },
    {
      label: 'Extra bags',
      describe: (fare) => describeExtraBaggage(fare.baggage, fare.currency),
    },
  ]

export function FareBaggageComparison({
  cabins,
  selectedProductIds,
  triggerClassName,
}: FareBaggageComparisonProps) {
  const [opened, setOpened] = useState(false)
  const fares = cabins.flatMap((cabin) => cabin.fares)

  return (
    <>
      <UnstyledButton
        className={triggerClassName}
        aria-haspopup="dialog"
        onClick={() => setOpened(true)}
      >
        Compare all fares
      </UnstyledButton>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title="Compare all fares"
        closeButtonProps={{ 'aria-label': 'Close fare comparison' }}
        size="xl"
        centered
      >
        <p className={styles.description}>
          Compare prices and baggage allowances across cabins.
        </p>
        <div
          className={styles.tableScroll}
          role="region"
          aria-label="Baggage table. Scroll horizontally to compare all fares."
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.rowHeader}>
                  Allowance
                </th>
                {fares.map((fare) => (
                  <th
                    key={fare.productId}
                    scope="col"
                    className={`${styles.fareHeader} ${selectedProductIds.has(fare.productId) ? styles.selected : ''}`}
                  >
                    <span className={styles.cabinName}>{fare.cabinClass}</span>
                    <span className={styles.fareName}>{fare.brand}</span>
                    <span className={styles.price}>
                      {formatMoney(fare.amount, fare.currency)}
                    </span>
                    {selectedProductIds.has(fare.productId) && (
                      <span className={styles.selectedLabel}>Selected</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BAGGAGE_ROWS.map(({ label, describe }) => (
                <tr key={label}>
                  <th scope="row" className={styles.rowHeader}>
                    {label}
                  </th>
                  {fares.map((fare) => (
                    <td
                      key={fare.productId}
                      className={`${styles.value} ${selectedProductIds.has(fare.productId) ? styles.selected : ''}`}
                    >
                      {describe(fare)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  )
}
