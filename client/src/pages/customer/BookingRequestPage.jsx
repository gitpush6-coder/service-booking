import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alert from '../../components/common/Alert.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import TextInput from '../../components/common/TextInput.jsx'
import TextareaInput from '../../components/common/TextareaInput.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PageHeading from '../../components/layout/PageHeading.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'
import {
  fetchActiveServiceById,
  fetchAvailableProviderOffer,
} from '../../services/catalogService.js'
import { createBooking } from '../../services/bookingService.js'
import { getCatalogErrorMessage } from '../../utils/catalogErrors.js'
import {
  formatBookingAddress,
  getBookingErrorMessage,
} from '../../utils/bookingPresentation.js'
import { formatPrice } from '../../utils/formatPrice.js'

const emptyAddress = {
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
}

function getTodayInIndia() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function BookingRequestPage() {
  const { serviceId, providerId } = useParams()
  const navigate = useNavigate()
  const [service, setService] = useState(null)
  const [offer, setOffer] = useState(null)
  const [requestStatus, setRequestStatus] = useState('loading')
  const [requestError, setRequestError] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('')
  const [address, setAddress] = useState(emptyAddress)
  const [customerNotes, setCustomerNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submissionError, setSubmissionError] = useState('')
  const [createdBookingId, setCreatedBookingId] = useState('')
  const submissionLock = useRef(false)
  const requestId = useRef(0)

  const loadRequestInfo = useCallback(async () => {
    const currentRequestId = ++requestId.current
    setRequestStatus('loading')
    setRequestError('')
    setService(null)
    setOffer(null)

    try {
      const activeService = await fetchActiveServiceById(serviceId)
      if (currentRequestId !== requestId.current) return
      if (!activeService) {
        setRequestStatus('missing')
        return
      }

      const availableOffer = await fetchAvailableProviderOffer(activeService, providerId)
      if (currentRequestId !== requestId.current) return
      setService(activeService)
      setOffer(availableOffer)
      setRequestStatus('ready')
    } catch (error) {
      if (currentRequestId !== requestId.current) return
      setRequestError(getCatalogErrorMessage(error))
      setRequestStatus('error')
    }
  }, [providerId, serviceId])

  useEffect(() => {
    void loadRequestInfo()
    return () => {
      requestId.current += 1
    }
  }, [loadRequestInfo])

  function updateAddress(field, value) {
    setAddress((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submissionLock.current || !service || !offer || createdBookingId) return

    submissionLock.current = true
    setSubmitting(true)
    setSubmissionError('')

    try {
      const result = await createBooking({
        providerId,
        serviceId,
        expectedPriceMinor: offer.customPrice,
        scheduledDate,
        scheduledTime,
        address,
        customerNotes,
      })
      setCreatedBookingId(result.bookingId)
    } catch (error) {
      if (error?.code === 'booking/price-changed') {
        await loadRequestInfo()
      }
      setSubmissionError(getBookingErrorMessage(
        error,
        'We could not submit your booking request. Please try again.',
      ))
      submissionLock.current = false
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicWebsiteLayout>
      <SectionContainer className="bg-soft-background">
        <PageContainer className="max-w-5xl">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm">
            <Link className="font-medium text-primary hover:text-primary-hover" to="/services">
              Browse services
            </Link>
          </nav>
          <PageHeading
            description="Send a booking request to the selected provider. Your appointment is not confirmed until the provider accepts."
            eyebrow="Customer booking request"
            title="Request an appointment"
          />

          {requestStatus === 'loading' && (
            <Card className="mt-6">
              <p className="type-body" role="status">Loading the selected service offer…</p>
            </Card>
          )}
          {requestStatus === 'error' && (
            <Card className="mt-6">
              <Alert role="alert" variant="error">{requestError}</Alert>
              <Button className="mt-4" onClick={loadRequestInfo} variant="outline">
                Retry
              </Button>
            </Card>
          )}
          {requestStatus === 'missing' && (
            <div className="mt-6">
              <EmptyState
                action={<Link className="ui-button ui-button--primary" to="/services">Browse services</Link>}
                description="The service is inactive or could not be found."
                title="Service unavailable"
              />
            </div>
          )}
          {requestStatus === 'ready' && !offer && (
            <div className="mt-6">
              <EmptyState
                action={<Link className="ui-button ui-button--primary" to={`/services/${serviceId}`}>View service</Link>}
                description="This provider offer is no longer active or available. Choose another available provider."
                title="Provider offer unavailable"
              />
            </div>
          )}
          {requestStatus === 'ready' && service && offer && (
            <>
              {createdBookingId ? (
                <Card className="mt-6">
                  <Alert role="status" variant="success">
                    Your booking request was sent. It is pending provider acceptance.
                  </Alert>
                  <p className="type-body mt-4">
                    Booking reference: <span className="font-semibold">{createdBookingId.slice(0, 8).toUpperCase()}</span>
                  </p>
                  <Link className="ui-button ui-button--primary mt-5" to="/customer/dashboard#recent-bookings">
                    View my bookings
                  </Link>
                </Card>
              ) : (
                <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(17rem,0.7fr)]">
                  <Card>
                    <h2 className="type-card-title">Appointment details</h2>
                    {submissionError && (
                      <Alert className="mt-4" role="alert" variant="error">
                        {submissionError}
                      </Alert>
                    )}
                    <form className="mt-5 grid gap-5" onSubmit={handleSubmit}>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <TextInput
                          id="booking-date"
                          label="Appointment date"
                          min={getTodayInIndia()}
                          onChange={(event) => setScheduledDate(event.target.value)}
                          required
                          type="date"
                          value={scheduledDate}
                        />
                        <TextInput
                          id="booking-time"
                          label="Appointment time (India time)"
                          onChange={(event) => setScheduledTime(event.target.value)}
                          required
                          type="time"
                          value={scheduledTime}
                        />
                      </div>

                      <fieldset className="grid gap-5">
                        <legend className="type-label mb-1">Service address</legend>
                        <TextInput
                          autoComplete="address-line1"
                          id="booking-address-line1"
                          label="Address line 1"
                          maxLength={200}
                          onChange={(event) => updateAddress('line1', event.target.value)}
                          required
                          value={address.line1}
                        />
                        <TextInput
                          autoComplete="address-line2"
                          id="booking-address-line2"
                          label="Address line 2 (optional)"
                          maxLength={200}
                          onChange={(event) => updateAddress('line2', event.target.value)}
                          value={address.line2}
                        />
                        <div className="grid gap-5 sm:grid-cols-2">
                          <TextInput
                            autoComplete="address-level2"
                            id="booking-city"
                            label="City"
                            maxLength={100}
                            onChange={(event) => updateAddress('city', event.target.value)}
                            required
                            value={address.city}
                          />
                          <TextInput
                            autoComplete="address-level1"
                            id="booking-state"
                            label="State"
                            maxLength={100}
                            onChange={(event) => updateAddress('state', event.target.value)}
                            required
                            value={address.state}
                          />
                          <TextInput
                            autoComplete="postal-code"
                            id="booking-pincode"
                            label="PIN code"
                            maxLength={20}
                            onChange={(event) => updateAddress('pincode', event.target.value)}
                            required
                            value={address.pincode}
                          />
                        </div>
                      </fieldset>

                      <TextareaInput
                        id="booking-notes"
                        label="Note for the provider (optional)"
                        maxLength={1000}
                        onChange={(event) => setCustomerNotes(event.target.value)}
                        rows={4}
                        value={customerNotes}
                      />
                      <Button className="w-full sm:w-auto" disabled={submitting} type="submit">
                        {submitting ? 'Sending request…' : 'Send booking request'}
                      </Button>
                    </form>
                  </Card>

                  <Card className="lg:sticky lg:top-6">
                    <h2 className="type-card-title">Booking summary</h2>
                    <dl className="mt-4 grid gap-4">
                      <div>
                        <dt className="type-helper">Service</dt>
                        <dd className="mt-1 text-sm font-medium text-navy">{service.name}</dd>
                      </div>
                      <div>
                        <dt className="type-helper">Provider</dt>
                        <dd className="mt-1 text-sm font-medium text-navy">{offer.businessName}</dd>
                        <dd className="type-helper">{offer.city}, {offer.state}</dd>
                      </div>
                      <div>
                        <dt className="type-helper">Provider offer price</dt>
                        <dd className="mt-1 text-xl font-semibold text-navy">
                          {formatPrice(offer.customPrice, offer.currency)}
                        </dd>
                      </div>
                      <div>
                        <dt className="type-helper">Requested appointment</dt>
                        <dd className="mt-1 text-sm text-navy">
                          {scheduledDate || 'Choose a date'} · {scheduledTime || 'Choose a time'} IST
                        </dd>
                      </div>
                      <div>
                        <dt className="type-helper">Service address</dt>
                        <dd className="mt-1 text-sm text-navy">{formatBookingAddress(address)}</dd>
                      </div>
                    </dl>
                    <p className="type-helper mt-5 border-t border-border pt-4">
                      This request starts as pending. The provider must accept it before the appointment is confirmed.
                    </p>
                  </Card>
                </div>
              )}
            </>
          )}
        </PageContainer>
      </SectionContainer>
    </PublicWebsiteLayout>
  )
}

export default BookingRequestPage
