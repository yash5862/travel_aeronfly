import '~/css/skeleton.css'

type Variant = 'table-row' | 'card' | 'bank-card'

type Props = {
  count?: number
  variant?: Variant
  rateRows?: number
  /** When set, renders a generic row with N cells (for `DataTable`). Omit for report-style rows. */
  columns?: number
  /** Tighter row padding for admin tables */
  compact?: boolean
}

function SkeletonTableRow({ columns, compact }: { columns?: number; compact?: boolean }) {
  if (columns !== undefined) {
    return (
      <tr className={compact ? 'skeleton-row skeleton-row--compact' : 'skeleton-row'}>
        {Array.from({ length: columns }, (_, index) => (
          <td key={index}>
            <div className="skeleton-bone skeleton-bone--md" />
          </td>
        ))}
      </tr>
    )
  }

  return (
    <tr className="skeleton-row">
      <td>
        <div className="skeleton-bone skeleton-bone--sm" />
        <div className="skeleton-bone skeleton-bone--xs" />
      </td>
      <td>
        <div className="skeleton-bone skeleton-bone--md" />
        <div className="skeleton-bone skeleton-bone--sm" />
        <div className="skeleton-bone skeleton-bone--xs" />
      </td>
      <td>
        <div className="skeleton-bone skeleton-bone--md" />
        <div className="skeleton-bone skeleton-bone--sm" />
        <div className="skeleton-bone skeleton-bone--sm" />
        <div className="skeleton-bone skeleton-bone--xs" />
      </td>
      <td>
        <div className="skeleton-bone skeleton-bone--md" />
        <div className="skeleton-bone skeleton-bone--xs" />
        <div className="skeleton-bone skeleton-bone--xs" />
      </td>
      <td>
        <div className="skeleton-bone skeleton-bone--badge" />
      </td>
    </tr>
  )
}

function SkeletonCard({ rateRows = 7 }: { rateRows?: number }) {
  return (
    <div className="skeleton-card">
      <div className="skeleton-card__header">
        <div className="skeleton-bone skeleton-bone--title" />
        <div className="skeleton-card__tags">
          <div className="skeleton-bone skeleton-bone--tag" />
          <div className="skeleton-bone skeleton-bone--tag" />
          <div className="skeleton-bone skeleton-bone--tag" />
        </div>
        <div className="skeleton-bone skeleton-bone--meta" />
      </div>
      <div className="skeleton-card__body">
        <div className="skeleton-card__rates">
          {Array.from({ length: rateRows }, (_, i) => (
            <div key={i} className="skeleton-card__rate-row">
              <div className="skeleton-bone skeleton-bone--rate-label" />
              <div className="skeleton-bone skeleton-bone--rate-value" />
            </div>
          ))}
        </div>
        <div className="skeleton-bone skeleton-bone--go" />
      </div>
    </div>
  )
}

function SkeletonBankCard() {
  return (
    <div className="skeleton-bank-card">
      <div className="skeleton-bank-card__visual">
        <div className="skeleton-bone skeleton-bone--circle" />
      </div>
      <div className="skeleton-bank-card__text">
        <div className="skeleton-bone skeleton-bone--md" />
        <div className="skeleton-bone skeleton-bone--xs" />
      </div>
    </div>
  )
}

export default function SkeletonLoader({
  count = 5,
  variant = 'table-row',
  rateRows = 7,
  columns,
  compact,
}: Props) {
  const items = Array.from({ length: count }, (_, i) => i)

  if (variant === 'table-row') {
    return (
      <>
        {items.map((i) => (
          <SkeletonTableRow key={i} columns={columns} compact={compact} />
        ))}
      </>
    )
  }

  if (variant === 'card') {
    return (
      <>
        {items.map((i) => (
          <SkeletonCard key={i} rateRows={rateRows} />
        ))}
      </>
    )
  }

  return (
    <>
      {items.map((i) => (
        <SkeletonBankCard key={i} />
      ))}
    </>
  )
}
