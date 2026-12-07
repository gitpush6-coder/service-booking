import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import BookingCard from './BookingCard.jsx'
import BookingContact from './BookingContact.jsx'
import EmptyState from '../common/EmptyState.jsx'
import {
  cancelBooking,
  fetchCustomerBookings,
} from '../../services/bookingService.js'
import { getBookingErrorMessage } from '../../utils/bookingPresentation.js'

const pageSize = 20

function CustomerBookingsSection() {
  const [bookings, setBookings] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [loadMoreError, setLoadMoreError] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [actionId, setActionId] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const lastDocument = useRef(null)
  const actionLock = useRef(false)

  const loadBookings = useCallback(async (append = false) => {
    if (append) {
      setLoadingMore(true)
      setLoadMoreError('')
    } else {
      setStatus('loading')
      setError('')
      setLoadMoreError('')
      lastDocument.current = null
    }

    try {
      const result = await fetchCustomerBookings({
        pageSize,
        lastDocument: append ? lastDocument.current : null,
      })
      setBookings((current) => append
        ? [...current, ...result.bookings]
        : result.bookings)
      lastDocument.current = result.lastDocument
      setHasMore(result.hasMore)
      setStatus('ready')
    } catch (loadError) {
      const message = getBookingErrorMessage(
        loadError,
        'We could not load your bookings. Check your connection and try again.',
      )
      if (append) {
        setLoadMoreError(message)
      } else {
        setError(message)
        setStatus('error')
      }
    } finally {
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    void loadBookings()
  }, [loadBookings])

  async function handleCancel(booking) {
    if (actionLock.current) return
    const confirmed = window.confirm(
      'Cancel this booking request? This cannot be undone.',
    )
    if (!confirmed) return

    actionLock.current = true
    setActionId(booking.id)
    setActionError('')
    setActionMessage('')
    try {
      await cancelBooking({ bookingId: booking.id })
      setActionMessage('The booking was cancelled.')
      await loadBookings()
    } catch (actionFailure) {
      setActionError(getBookingErrorMessage(
        actionFailure,
        'We could not cancel this booking. Refresh and try again.',
      ))
    } finally {
      actionLock.current = false
      setActionId('')
    }
  }

  return (
    <section
      aria-labelledby="recent-bookings-title"
      className="mt-8 scroll-mt-24"
      id="recent-bookings"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
            Booking activity
          </p>
          <h2 className="text-xl font-bold tracking-tight text-slate-900" id="recent-bookings-title">
            My bookings
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Review appointment requests and their current status.
          </p>
        </div>
        <Button
          className="border-slate-200 shadow-sm"
          disabled={status === 'loading' || loadingMore}
          onClick={() => { void loadBookings() }}
          variant="outline"
        >
          {status === 'loading' ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {actionError && <Alert className="mb-4" role="alert" variant="error">{actionError}</Alert>}
      {actionMessage && <Alert className="mb-4" role="status" variant="success">{actionMessage}</Alert>}
      {loadMoreError && <Alert className="mb-4" role="alert" variant="error">{loadMoreError}</Alert>}

      {status === 'loading' && bookings.length === 0 && (
        <div
          aria-live="polite"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          role="status"
        >
          <span className="sr-only">Loading your bookings…</span>
          <div className="ui-skeleton h-4 w-48 max-w-full" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="ui-skeleton h-4 w-40 max-w-full" />
            <div className="ui-skeleton h-4 w-32 max-w-full" />
          </div>
        </div>
      )}
      {status === 'error' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Alert role="alert" variant="error">{error}</Alert>
          <Button className="mt-4" onClick={() => { void loadBookings() }} variant="outline">
            Retry
          </Button>
        </div>
      )}
      {status === 'ready' && bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 sm:px-8">
          <EmptyState
            action={<Link className="ui-button ui-button--primary" to="/services">Explore services</Link>}
            description="When you request an appointment, it will appear here."
            title="No bookings yet"
          />
        </div>
      )}
      {bookings.length > 0 && (
        <div className="grid min-w-0 gap-4">
          {bookings.map((booking) => (
            <BookingCard booking={booking} key={booking.id}>
              <BookingContact booking={booking} />
              {['pending', 'accepted'].includes(booking.status) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <Button
                    className="border-slate-200 shadow-sm"
                    disabled={Boolean(actionId)}
                    onClick={() => { void handleCancel(booking) }}
                    size="small"
                    variant="outline"
                  >
                    {actionId === booking.id ? 'Cancelling…' : 'Cancel booking'}
                  </Button>
                </div>
              )}
            </BookingCard>
          ))}
          {hasMore && (
            <div className="text-center">
              <Button
                className="border-slate-200 shadow-sm"
                disabled={loadingMore}
                onClick={() => { void loadBookings(true) }}
                variant="outline"
              >
                {loadingMore ? 'Loading…' : 'Load more bookings'}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default CustomerBookingsSection
