import { type ReactNode } from 'react'
import SkeletonLoader from '~/components/ui/SkeletonLoader'
import '~/css/dashboard_ui.css'

interface Column<T> {
  key: keyof T | string
  header: string
  width?: string
  align?: 'left' | 'right' | 'center'
  render?: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  emptyMessage?: string
  loading?: boolean
  skeletonRowCount?: number
  rowClassName?: (row: T) => string | undefined
}

/** Compact admin list table with skeleton preloader. */
export function DataTable<T extends { id?: string | number }>({
  data,
  columns,
  emptyMessage = 'No data available',
  loading = false,
  skeletonRowCount = 6,
  rowClassName,
}: DataTableProps<T>) {
  if (!loading && data.length === 0) {
    return <div className="admin-table-empty">{emptyMessage}</div>
  }

  const hasWidths = columns.some((c) => c.width)

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        {hasWidths && (
          <colgroup>
            {columns.map((column) => (
              <col
                key={String(column.key)}
                style={column.width ? { width: column.width } : undefined}
              />
            ))}
          </colgroup>
        )}
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={column.className}
                style={column.align ? { textAlign: column.align } : undefined}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonLoader
              variant="table-row"
              count={skeletonRowCount}
              columns={columns.length}
              compact
            />
          ) : (
            data.map((row, index) => (
              <tr key={row.id ?? `row-${index}`} className={rowClassName?.(row) || undefined}>
                {columns.map((column) => (
                  <td
                    key={String(column.key)}
                    className={column.className}
                    style={column.align ? { textAlign: column.align } : undefined}
                  >
                    {column.render ? column.render(row) : String(row[column.key as keyof T] ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
