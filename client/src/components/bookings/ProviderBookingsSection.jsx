import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import BookingCard from './BookingCard.jsx'
import BookingContact from './BookingContact.jsx'
import EmptyState from '../common/EmptyState.jsx'
import {
  acceptBooking,
  completeBooking,
  fetchProviderBookings,
  rejectBooking,
  startBooking,
} from '../../services/bookingService.js'
import { getBookingErrorMessage } from '../../utils/bookingPresentation.js'

const pageSize = 20

function ProviderBookingsSection() {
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
      const result = await fetchProviderBookings({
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
        'We could not load booking requests. Check your connection and try again.',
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

  async function handleTransition(booking, nextStatus) {
    if (actionLock.current) return
    if (nextStatus === 'accepted') {
      const confirmed = window.confirm(
        'Pending requests do not reserve appointment times. Confirm that you checked your availability before accepting.',
      )
      if (!confirmed) return
    }
    if (
      nextStatus === 'rejected'
      && !window.confirm('Reject this booking request? This cannot be undone.')
    ) {
      return
    }

    const transitions = {
      accepted: acceptBooking,
      rejected: rejectBooking,
      in_progress: startBooking,
      completed: completeBooking,
    }
    const transition = transitions[nextStatus]
    if (!transition) return

    actionLock.current = true
    setActionId(booking.id)
    setActionError('')
    setActionMessage('')
    try {
      await transition(booking.id)
      setActionMessage(
        nextStatus === 'accepted'
          ? 'Booking accepted. Provider contact is now available to the assigned participants.'
          : `Booking status updated to ${nextStatus.replace('_', ' ')}.`,
      )
      await loadBookings()
    } catch (actionFailure) {
      setActionError(getBookingErrorMessage(
        actionFailure,
        'We could not update this booking. Refresh and try again.',
      ))
    } finally {
      actionLock.current = false
      setActionId('')
    }
  }

  return (
    <section
      aria-labelledby="provider-bookings-title"
      className="mt-8 scroll-mt-24"
      id="booking-requests"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
            Incoming work
          </p>
          <h2 className="text-xl font-bold tracking-tight text-slate-900" id="provider-bookings-title">
            Booking requests
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Review requests and update their status.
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

      <Alert className="mb-4 border-amber-200 bg-amber-50/70 text-amber-900" role="note" variant="warning">
        Pending requests do not reserve appointment slots. Check your availability manually before accepting.
      </Alert>
      {actionError && <Alert className="mb-4" role="alert" variant="error">{actionError}</Alert>}
      {actionMessage && <Alert className="mb-4" role="status" variant="success">{actionMessage}</Alert>}
      {loadMoreError && <Alert className="mb-4" role="alert" variant="error">{loadMoreError}</Alert>}

      {status === 'loading' && bookings.length === 0 && (
        <div
          aria-live="polite"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          role="status"
        >
          <span className="sr-only">Loading booking requests…</span>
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
            description="New requests for your listed services will appear here."
            title="No booking requests yet"
          />
        </div>
      )}
      {bookings.length > 0 && (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <BookingCard booking={booking} key={booking.id}>
              <BookingContact booking={booking} />
              {booking.status === 'pending' && (
                <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                  <Button
                    className="shadow-sm"
                    disabled={Boolean(actionId)}
                    onClick={() => { void handleTransition(booking, 'accepted') }}
                    size="small"
                  >
                    {actionId === booking.id ? 'Updating…' : 'Accept'}
                  </Button>
                  <Button
                    className="border-slate-200 shadow-sm"
                    disabled={Boolean(actionId)}
                    onClick={() => { void handleTransition(booking, 'rejected') }}
                    size="small"
                    variant="outline"
                  >
                    Reject
                  </Button>
                </div>
              )}
              {booking.status === 'accepted' && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <Button
                    className="shadow-sm"
                    disabled={Boolean(actionId)}
                    onClick={() => { void handleTransition(booking, 'in_progress') }}
                    size="small"
                  >
                    Start service
                  </Button>
                </div>
              )}
              {booking.status === 'in_progress' && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <Button
                    className="shadow-sm"
                    disabled={Boolean(actionId)}
                    onClick={() => { void handleTransition(booking, 'completed') }}
                    size="small"
                  >
                    Complete service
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
                {loadingMore ? 'Loading…' : 'Load more requests'}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default ProviderBookingsSection
