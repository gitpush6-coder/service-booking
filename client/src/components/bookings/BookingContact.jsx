import { useState } from 'react'
import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import { fetchBookingContact } from '../../services/bookingService.js'
import { getBookingErrorMessage } from '../../utils/bookingPresentation.js'

const contactStatuses = new Set(['accepted', 'in_progress', 'completed'])

function BookingContact({ booking }) {
  const [contact, setContact] = useState(null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  if (!contactStatuses.has(booking.status)) return null

  async function loadContact() {
    setStatus('loading')
    setError('')
    try {
      const nextContact = await fetchBookingContact(booking.id)
      setContact(nextContact)
      setStatus(nextContact ? 'ready' : 'unavailable')
    } catch (loadError) {
      if (['permission-denied', 'firestore/permission-denied'].includes(loadError?.code)) {
        setError('Provider contact is unavailable or the 30-day post-completion access period has expired.')
      } else {
        setError(getBookingErrorMessage(
          loadError,
          'We could not load provider contact. Please try again.',
        ))
      }
      setStatus('error')
    }
  }

  return (
    <div className="mt-4 border-t border-border pt-4">
      {status === 'ready' && contact ? (
        <p className="type-body">
          Provider phone:{' '}
          <a className="font-semibold text-primary hover:text-primary-hover" href={`tel:${contact.providerPhone}`}>
            {contact.providerPhone}
          </a>
        </p>
      ) : (
        <>
          {status === 'unavailable' && (
            <p className="type-helper" role="status">No provider contact is available for this booking.</p>
          )}
          {status === 'error' && (
            <Alert className="mb-3" role="alert" variant="error">{error}</Alert>
          )}
          <Button
            disabled={status === 'loading'}
            onClick={loadContact}
            size="small"
            variant="outline"
          >
            {status === 'loading'
              ? 'Loading contact…'
              : status === 'error'
                ? 'Retry contact'
                : 'Show provider contact'}
          </Button>
        </>
      )}
    </div>
  )
}

export default BookingContact
