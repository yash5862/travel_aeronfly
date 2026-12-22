import { navigateListGet } from '~/lib/inertia_list_navigation'
import '~/css/dashboard_ui.css'

type PaginationMeta = {
  currentPage: number
  lastPage: number
  total: number
  perPage: number
}

type Props = {
  meta: PaginationMeta
  baseUrl?: string
  params?: Record<string, string | number | null | undefined>
  onPageChange?: (page: number) => void
  className?: string
}

export function Pagination({ meta, baseUrl, params = {}, onPageChange, className = '' }: Props) {
  if (meta.lastPage <= 1) {
    return null
  }

  function goTo(page: number) {
    if (onPageChange) {
      onPageChange(page)
      return
    }
    if (!baseUrl) {
      return
    }

    navigateListGet(baseUrl, {
      ...params,
      page,
    })
  }

  const pages = Array.from({ length: meta.lastPage }, (_, i) => i + 1).filter(
    (page) => page === 1 || page === meta.lastPage || Math.abs(page - meta.currentPage) <= 2
  )

  return (
    <div className={`dash-pagination${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="dash-pagination__btn"
        disabled={meta.currentPage <= 1}
        onClick={() => goTo(meta.currentPage - 1)}
      >
        ‹
      </button>

      {pages.map((page, index) => (
        <span key={page}>
          {index > 0 && pages[index - 1] !== page - 1 ? (
            <span className="dash-pagination__dots">…</span>
          ) : null}
          <button
            type="button"
            className={`dash-pagination__btn${page === meta.currentPage ? ' dash-pagination__btn--active' : ''}`}
            onClick={() => goTo(page)}
          >
            {page}
          </button>
        </span>
      ))}

      <button
        type="button"
        className="dash-pagination__btn"
        disabled={meta.currentPage >= meta.lastPage}
        onClick={() => goTo(meta.currentPage + 1)}
      >
        ›
      </button>
    </div>
  )
}
