import { formatRupeeFromPaise } from '~/lib/money'

type Props = {
  balance: number
  lockedBalance: number
  spendable: number
  showBreakdown?: boolean
}

export function MemberWalletBalanceCell({
  balance,
  lockedBalance,
  spendable,
  showBreakdown = false,
}: Props) {
  if (!showBreakdown) {
    return (
      <div className="members-wallet-cell members-wallet-cell--simple">
        <span className="members-wallet-cell__total-only">{formatRupeeFromPaise(balance)}</span>
      </div>
    )
  }

  return (
    <div className="members-wallet-cell members-wallet-cell--table">
      <table className="members-wallet-table">
        <tbody>
          <tr>
            <th scope="row" className="members-wallet-table__label">
              Wallet
            </th>
            <td className="members-wallet-table__value">{formatRupeeFromPaise(balance)}</td>
          </tr>
          <tr>
            <th scope="row" className="members-wallet-table__label">
              Spendable
            </th>
            <td className="members-wallet-table__value">{formatRupeeFromPaise(spendable)}</td>
          </tr>
          <tr>
            <th scope="row" className="members-wallet-table__label">
              Locked
            </th>
            <td className="members-wallet-table__value members-wallet-table__value--locked">
              {formatRupeeFromPaise(lockedBalance)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
