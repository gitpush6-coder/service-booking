import Badge from '../common/Badge.jsx'
import Card from '../common/Card.jsx'
import {
  formatBookingAddress,
  formatBookingAppointment,
  formatBookingPrice,
  getBookingStatusPresentation,
} from '../../utils/bookingPresentation.js'

function BookingCard({ booking, children }) {
  const [statusLabel, badgeStatus] = getBookingStatusPresentation(booking.status)
  const appointmentLabel = formatBookingAppointment(booking.scheduledAt)
  const appointmentIso = typeof booking.scheduledAt?.toDate === 'function'
    ? booking.scheduledAt.toDate().toISOString()
    : undefined

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-helper">Booking ref. {booking.id.slice(0, 8).toUpperCase()}</p>
          <h3 className="type-card-title mt-1">
            {booking.serviceSnapshot?.serviceName || 'Service booking'}
          </h3>
          <p className="type-body mt-1">
            Provider: {booking.serviceSnapshot?.providerBusinessName || 'Provider'}
          </p>
        </div>
        <Badge status={badgeStatus}>{statusLabel}</Badge>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="type-helper">Appointment</dt>
          <dd className="mt-1 text-sm font-medium text-navy">
            <time dateTime={appointmentIso}>{appointmentLabel}</time>
          </dd>
        </div>
        <div>
          <dt className="type-helper">Booking price</dt>
          <dd className="mt-1 text-sm font-semibold text-navy">
            {formatBookingPrice(booking.priceSnapshot)}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="type-helper">Service address</dt>
          <dd className="mt-1 text-sm text-navy">{formatBookingAddress(booking.address)}</dd>
        </div>
      </dl>

      {children}
    </Card>
  )
}

export default BookingCard
