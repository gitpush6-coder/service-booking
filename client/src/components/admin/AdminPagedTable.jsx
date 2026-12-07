import { useEffect, useRef, useState } from 'react'
import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import EmptyState from '../common/EmptyState.jsx'
import TextInput from '../common/TextInput.jsx'
import { getAdminErrorMessage } from '../../utils/adminErrors.js'

function AdminPagedTable({
  columns,
  emptyDescription,
  emptyTitle,
  fetchPage,
  renderActions,
  refreshKey = 0,
  searchPlaceholder,
}) {
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')
  const [cursorStack, setCursorStack] = useState([null])
  const [pageIndex, setPageIndex] = useState(0)
  const [page, setPage] = useState({ items: [], hasMore: false, nextCursor: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const requestId = useRef(0)
  const cursor = cursorStack[pageIndex] ?? null

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = searchText.trim()
      if (nextSearch !== search) {
        setCursorStack([null])
        setPageIndex(0)
        setSearch(nextSearch)
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search, searchText])

  useEffect(() => {
    const currentRequestId = ++requestId.current
    setLoading(true)
    setError('')

    fetchPage({ cursor, search })
      .then((result) => {
        if (currentRequestId === requestId.current) setPage(result)
      })
      .catch((loadError) => {
        if (currentRequestId === requestId.current) {
          setPage({ items: [], hasMore: false, nextCursor: null })
          setError(getAdminErrorMessage(loadError, 'load these records'))
        }
      })
      .finally(() => {
        if (currentRequestId === requestId.current) setLoading(false)
      })

    return () => {
      requestId.current += 1
    }
  }, [cursor, fetchPage, refreshKey, retryKey, search])

  const goToNextPage = () => {
    if (!page.hasMore || !page.nextCursor) return
    setCursorStack((current) => [...current.slice(0, pageIndex + 1), page.nextCursor])
    setPageIndex((current) => current + 1)
  }

  const goToPreviousPage = () => {
    setPageIndex((current) => Math.max(0, current - 1))
  }

  return (
    <div>
      <div className="mb-5 max-w-md rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
        <TextInput
          autoComplete="off"
          id="admin-record-search"
          label="Search"
          onChange={(event) => setSearchText(event.target.value)}
          placeholder={searchPlaceholder}
          type="search"
          value={searchText}
        />
      </div>

      {error && (
        <Alert className="mb-5" variant="error">
          {error}
          <Button className="ml-3" onClick={() => setRetryKey((current) => current + 1)} variant="outline">
            Retry
          </Button>
        </Alert>
      )}

      {loading ? (
        <div
          aria-live="polite"
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
          role="status"
        >
          <span className="sr-only">Loading records…</span>
          <div className="mb-5 grid grid-cols-3 gap-4 border-b border-slate-100 pb-4 sm:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <span aria-hidden="true" className="ui-skeleton h-3 w-24 max-w-full" key={item} />
            ))}
          </div>
          <div className="space-y-5">
            {[0, 1, 2, 3].map((item) => (
              <div aria-hidden="true" className="grid grid-cols-3 gap-4 sm:grid-cols-4" key={item}>
                <span className="ui-skeleton h-4 w-36 max-w-full" />
                <span className="ui-skeleton h-4 w-28 max-w-full" />
                <span className="ui-skeleton h-4 w-20 max-w-full" />
                <span className="ui-skeleton hidden h-4 w-24 max-w-full sm:block" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? null : page.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-10 sm:px-8">
          <EmptyState
            description={search
              ? 'Try another search term or clear your search.'
              : emptyDescription}
            title={search ? 'No matching records' : emptyTitle}
          />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[42rem] border-collapse text-left">
              <thead className="bg-slate-50">
                <tr>
                  {columns.map((column) => (
                    <th
                      className="whitespace-nowrap px-4 py-3.5 text-[0.7rem] font-bold uppercase tracking-[0.1em] text-slate-500 sm:px-5"
                      key={column.key}
                      scope="col"
                    >
                      {column.label}
                    </th>
                  ))}
                  {renderActions && (
                    <th className="whitespace-nowrap px-4 py-3.5 text-[0.7rem] font-bold uppercase tracking-[0.1em] text-slate-500 sm:px-5" scope="col">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {page.items.map((item) => (
                  <tr className="transition-colors hover:bg-slate-50/80" key={item.id}>
                    {columns.map((column) => (
                      <td className="px-4 py-4 align-middle text-sm leading-5 text-slate-600 sm:px-5" key={column.key}>
                        {column.render(item)}
                      </td>
                    ))}
                    {renderActions && (
                      <td className="px-4 py-4 align-middle sm:px-5">
                        {renderActions(item)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p aria-live="polite" className="text-sm font-medium text-slate-500" role="status">
              Page {pageIndex + 1}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={pageIndex === 0 || loading}
                onClick={goToPreviousPage}
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={!page.hasMore || loading}
                onClick={goToNextPage}
                variant="outline"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default AdminPagedTable
