import { formatPrice } from './formatPrice.js'

const bookingStatusLabels = {
  pending: ['Pending', 'pending'],
  accepted: ['Accepted', 'active'],
  rejected: ['Rejected', 'inactive'],
  in_progress: ['In progress', 'active'],
  completed: ['Completed', 'completed'],
  cancelled: ['Cancelled', 'cancelled'],
}

export function getBookingStatusPresentation(status) {
  return bookingStatusLabels[status] ?? ['Unknown status', 'inactive']
}

export function formatBookingAppointment(scheduledAt) {
  if (!scheduledAt || typeof scheduledAt.toDate !== 'function') {
    return 'Appointment time unavailable'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(scheduledAt.toDate())
}

export function formatBookingAddress(address) {
  if (!address || typeof address !== 'object') return 'Address unavailable'

  return [
    address.line1,
    address.line2,
    address.landmark,
    address.city,
    address.state,
    address.pincode,
  ].filter((value) => typeof value === 'string' && value.trim()).join(', ')
    || 'Address unavailable'
}

export function formatBookingPrice(priceSnapshot) {
  if (
    !priceSnapshot
    || !Number.isInteger(priceSnapshot.amountMinor)
    || priceSnapshot.currency !== 'INR'
  ) {
    return 'Price unavailable'
  }

  return formatPrice(priceSnapshot.amountMinor, priceSnapshot.currency)
}

export function getBookingErrorMessage(error, fallback) {
  if (['permission-denied', 'firestore/permission-denied'].includes(error?.code)) {
    return 'Firestore rules denied this booking operation. Verify that the signed-in account is an assigned participant and that the booking is in an allowed state.'
  }

  const knownMessages = {
    'booking/cancellation-not-allowed': 'This booking can no longer be cancelled.',
    'booking/offer-unavailable': 'This provider offer is no longer available.',
    'booking/price-changed': 'The provider price changed. Review the refreshed offer summary before submitting again.',
    'booking/provider-unavailable': 'This provider is no longer available.',
    'booking/service-unavailable': 'This service is no longer available.',
    'booking/provider-phone-unavailable': 'Provider contact is unavailable. The provider may need to complete their private profile.',
    'booking/invalid-schedule': 'Choose a future appointment time in India Standard Time.',
    'booking/invalid-address': 'Check the required service address fields and try again.',
    'booking/invalid-notes': 'Booking notes must be 1,000 characters or fewer.',
    'booking/invalid-transition': 'This booking has changed and that action is no longer available. Refresh and try again.',
  }

  return knownMessages[error?.code] ?? fallback
}
