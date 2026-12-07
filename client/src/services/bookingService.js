import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
} from 'firebase/firestore'
import { auth } from '../firebase/auth.js'
import { firebaseConfigError } from '../firebase/config.js'
import { db } from '../firebase/firestore.js'

const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'in_progress',
  'completed',
  'cancelled',
]
const BOOKING_TIME_ZONE = 'Asia/Kolkata'
const MAX_PAGE_SIZE = 50

function createBookingError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

function requireFirestore() {
  if (!db) {
    throw createBookingError(
      'booking/not-configured',
      firebaseConfigError ?? 'Firestore is not configured.',
    )
  }

  return db
}

function requireCurrentUser() {
  const user = auth?.currentUser
  if (!user) {
    throw createBookingError('booking/unauthenticated', 'Sign in to continue.')
  }

  return user
}

function requireDocumentId(value, fieldName) {
  if (
    typeof value !== 'string'
    || !value.trim()
    || value.includes('/')
    || (fieldName === 'serviceId' && value.includes('~'))
  ) {
    throw createBookingError(
      'booking/invalid-input',
      `A valid ${fieldName} is required.`,
    )
  }

  return value
}

function parseIndiaScheduledAt(date, time) {
  if (
    typeof date !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || typeof time !== 'string'
    || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    throw createBookingError(
      'booking/invalid-schedule',
      'Choose a valid appointment date and time.',
    )
  }

  const calendarDate = new Date(`${date}T00:00:00.000Z`)
  if (
    Number.isNaN(calendarDate.getTime())
    || calendarDate.toISOString().slice(0, 10) !== date
  ) {
    throw createBookingError(
      'booking/invalid-schedule',
      'Choose a valid appointment date.',
    )
  }

  const scheduledDate = new Date(`${date}T${time}:00+05:30`)
  if (
    Number.isNaN(scheduledDate.getTime())
    || scheduledDate.getTime() <= Date.now()
  ) {
    throw createBookingError(
      'booking/invalid-schedule',
      'The appointment time must be in the future in Asia/Kolkata.',
    )
  }

  return Timestamp.fromDate(scheduledDate)
}

function normalizeBookingAddress(address) {
  if (!address || typeof address !== 'object' || Array.isArray(address)) {
    throw createBookingError(
      'booking/invalid-address',
      'Enter the service address.',
    )
  }

  const normalized = {}
  for (const field of ['line1', 'city', 'state', 'pincode']) {
    const value = typeof address[field] === 'string' ? address[field].trim() : ''
    const maxLength = field === 'line1' ? 200 : field === 'pincode' ? 20 : 100
    if (!value || value.length > maxLength) {
      throw createBookingError(
        'booking/invalid-address',
        `Enter a valid ${field} for the service address.`,
      )
    }
    normalized[field] = value
  }

  for (const field of ['line2', 'landmark']) {
    const value = typeof address[field] === 'string' ? address[field].trim() : ''
    const maxLength = field === 'line2' ? 200 : 200
    if (value.length > maxLength) {
      throw createBookingError(
        'booking/invalid-address',
        `The ${field} is too long.`,
      )
    }
    if (value) normalized[field] = value
  }

  return normalized
}

function normalizeCustomerNotes(customerNotes) {
  if (customerNotes === undefined || customerNotes === null) return ''
  if (typeof customerNotes !== 'string' || customerNotes.trim().length > 1000) {
    throw createBookingError(
      'booking/invalid-notes',
      'Notes must be 1,000 characters or fewer.',
    )
  }
  return customerNotes.trim()
}

function normalizeCancellationReason(cancellationReason) {
  if (cancellationReason === undefined || cancellationReason === null) return ''
  if (
    typeof cancellationReason !== 'string'
    || cancellationReason.trim().length > 500
  ) {
    throw createBookingError(
      'booking/invalid-cancellation-reason',
      'The cancellation reason must be 500 characters or fewer.',
    )
  }
  return cancellationReason.trim()
}

function validateProviderProfile(snapshot, providerId) {
  if (!snapshot.exists()) {
    throw createBookingError(
      'booking/provider-unavailable',
      'This provider is no longer available.',
    )
  }

  const profile = snapshot.data()
  if (
    profile.providerId !== providerId
    || profile.isActive !== true
    || typeof profile.businessName !== 'string'
    || !profile.businessName.trim()
  ) {
    throw createBookingError(
      'booking/provider-unavailable',
      'This provider is no longer available.',
    )
  }

  return profile
}

function validateService(snapshot, serviceId) {
  if (!snapshot.exists()) {
    throw createBookingError(
      'booking/service-unavailable',
      'This service is no longer available.',
    )
  }

  const service = snapshot.data()
  if (
    snapshot.id !== serviceId
    || service.isActive !== true
    || typeof service.name !== 'string'
    || !service.name.trim()
    || !Number.isInteger(service.duration)
    || service.duration <= 0
    || typeof service.currency !== 'string'
    || !/^[A-Z]{3}$/.test(service.currency)
    || typeof service.description !== 'string'
  ) {
    throw createBookingError(
      'booking/service-unavailable',
      'This service is no longer available.',
    )
  }

  return service
}

function validateProviderOffer(snapshot, providerId, serviceId, service) {
  const expectedId = `${providerId}~${serviceId}`
  if (!snapshot.exists()) {
    throw createBookingError(
      'booking/offer-unavailable',
      'This provider offer is no longer available.',
    )
  }

  const offer = snapshot.data()
  if (
    snapshot.id !== expectedId
    || offer.providerId !== providerId
    || offer.serviceId !== serviceId
    || offer.isAvailable !== true
    || !Number.isInteger(offer.customPrice)
    || offer.customPrice < 0
    || offer.currency !== service.currency
  ) {
    throw createBookingError(
      'booking/offer-unavailable',
      'This provider offer is no longer available.',
    )
  }

  return offer
}

function mapBooking(snapshot) {
  const data = snapshot.data()
  if (
    typeof data.customerId !== 'string'
    || typeof data.providerId !== 'string'
    || typeof data.serviceId !== 'string'
    || data.providerServiceId !== `${data.providerId}~${data.serviceId}`
    || !(data.scheduledAt instanceof Timestamp)
    || data.timeZone !== BOOKING_TIME_ZONE
    || !BOOKING_STATUSES.includes(data.status)
    || !(data.createdAt instanceof Timestamp)
    || !(data.updatedAt instanceof Timestamp)
  ) {
    throw createBookingError(
      'booking/invalid-document',
      'A booking record does not match the approved schema.',
    )
  }

  return { ...data, id: snapshot.id }
}

function validatePageOptions(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw createBookingError(
      'booking/invalid-page-options',
      'Booking page options are invalid.',
    )
  }
  const { pageSize = 20, lastDocument = null } = options

  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw createBookingError(
      'booking/invalid-page-size',
      `Page size must be an integer between 1 and ${MAX_PAGE_SIZE}.`,
    )
  }

  if (lastDocument !== null && typeof lastDocument?.id !== 'string') {
    throw createBookingError(
      'booking/invalid-cursor',
      'The booking page cursor is invalid.',
    )
  }

  return { pageSize, lastDocument }
}

async function fetchBookingsForParticipant(field, options) {
  const user = requireCurrentUser()
  const firestore = requireFirestore()
  const { pageSize, lastDocument } = validatePageOptions(options)
  const constraints = [
    where(field, '==', user.uid),
    where('status', 'in', BOOKING_STATUSES),
    orderBy('scheduledAt', 'desc'),
  ]
  if (lastDocument) constraints.push(startAfter(lastDocument))
  constraints.push(limit(pageSize + 1))

  const snapshot = await getDocs(query(collection(firestore, 'bookings'), ...constraints))
  const hasMore = snapshot.docs.length > pageSize
  const page = snapshot.docs.slice(0, pageSize)

  return {
    bookings: page.map(mapBooking),
    lastDocument: hasMore ? page[page.length - 1] : null,
    hasMore,
  }
}

async function transitionBooking(bookingId, expectedStatus, nextStatus) {
  const user = requireCurrentUser()
  const firestore = requireFirestore()
  const validBookingId = requireDocumentId(bookingId, 'bookingId')
  const bookingRef = doc(firestore, 'bookings', validBookingId)

  await runTransaction(firestore, async (transaction) => {
    const bookingSnapshot = await transaction.get(bookingRef)
    if (!bookingSnapshot.exists()) {
      throw createBookingError('booking/not-found', 'This booking could not be found.')
    }

    const booking = bookingSnapshot.data()
    if (booking.providerId !== user.uid) {
      throw createBookingError(
        'booking/not-assigned-provider',
        'Only the assigned provider can update this booking.',
      )
    }
    if (booking.status !== expectedStatus) {
      throw createBookingError(
        'booking/invalid-transition',
        `A ${booking.status} booking cannot be changed to ${nextStatus}.`,
      )
    }

    transaction.update(bookingRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    })
  })
}

export async function createBooking({
  providerId,
  serviceId,
  expectedPriceMinor,
  scheduledDate,
  scheduledTime,
  address,
  customerNotes,
}) {
  const user = requireCurrentUser()
  const firestore = requireFirestore()
  const validProviderId = requireDocumentId(providerId, 'providerId')
  const validServiceId = requireDocumentId(serviceId, 'serviceId')
  const scheduledAt = parseIndiaScheduledAt(scheduledDate, scheduledTime)
  const normalizedAddress = normalizeBookingAddress(address)
  const normalizedNotes = normalizeCustomerNotes(customerNotes)
  if (
    expectedPriceMinor !== undefined
    && (!Number.isInteger(expectedPriceMinor) || expectedPriceMinor < 0)
  ) {
    throw createBookingError('booking/invalid-input', 'The selected offer price is invalid.')
  }

  const userRef = doc(firestore, 'users', user.uid)
  const providerRef = doc(firestore, 'providerProfiles', validProviderId)
  const serviceRef = doc(firestore, 'services', validServiceId)
  const offerId = `${validProviderId}~${validServiceId}`
  const offerRef = doc(firestore, 'providerServices', offerId)
  const bookingRef = doc(collection(firestore, 'bookings'))

  await runTransaction(firestore, async (transaction) => {
    const [userSnapshot, providerSnapshot, serviceSnapshot, offerSnapshot] =
      await Promise.all([
        transaction.get(userRef),
        transaction.get(providerRef),
        transaction.get(serviceRef),
        transaction.get(offerRef),
      ])

    if (!userSnapshot.exists() || userSnapshot.data().role !== 'customer') {
      throw createBookingError(
        'booking/customer-role-required',
        'A customer account is required to request a booking.',
      )
    }

    const provider = validateProviderProfile(providerSnapshot, validProviderId)
    const service = validateService(serviceSnapshot, validServiceId)
    const offer = validateProviderOffer(
      offerSnapshot,
      validProviderId,
      validServiceId,
      service,
    )
    if (
      expectedPriceMinor !== undefined
      && offer.customPrice !== expectedPriceMinor
    ) {
      throw createBookingError(
        'booking/price-changed',
        'The provider offer price changed. Review the current price before booking.',
      )
    }
    const serviceSnapshotData = {
      serviceName: service.name,
      providerBusinessName: provider.businessName,
      durationMinutes: service.duration,
      ...(service.description.length <= 2000
        ? { description: service.description }
        : {}),
    }
    const booking = {
      customerId: user.uid,
      providerId: validProviderId,
      serviceId: validServiceId,
      providerServiceId: offerId,
      scheduledAt,
      timeZone: BOOKING_TIME_ZONE,
      address: normalizedAddress,
      ...(normalizedNotes ? { customerNotes: normalizedNotes } : {}),
      serviceSnapshot: serviceSnapshotData,
      priceSnapshot: {
        amountMinor: offer.customPrice,
        currency: offer.currency,
        pricingBasis: 'fixed',
      },
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }

    transaction.set(bookingRef, booking)
  })

  return { bookingId: bookingRef.id }
}

export async function fetchCustomerBookings(options = {}) {
  return fetchBookingsForParticipant('customerId', options)
}

export async function fetchProviderBookings(options = {}) {
  return fetchBookingsForParticipant('providerId', options)
}

export async function cancelBooking({ bookingId, cancellationReason } = {}) {
  const user = requireCurrentUser()
  const firestore = requireFirestore()
  const validBookingId = requireDocumentId(bookingId, 'bookingId')
  const normalizedReason = normalizeCancellationReason(cancellationReason)

  const bookingRef = doc(firestore, 'bookings', validBookingId)
  await runTransaction(firestore, async (transaction) => {
    const bookingSnapshot = await transaction.get(bookingRef)
    if (!bookingSnapshot.exists()) {
      throw createBookingError('booking/not-found', 'This booking could not be found.')
    }

    const booking = bookingSnapshot.data()
    if (booking.customerId !== user.uid) {
      throw createBookingError(
        'booking/not-assigned-customer',
        'Only the customer who requested this booking can cancel it.',
      )
    }
    if (!['pending', 'accepted'].includes(booking.status)) {
      throw createBookingError(
        'booking/cancellation-not-allowed',
        'This booking can no longer be cancelled by the customer.',
      )
    }

    transaction.update(bookingRef, {
      status: 'cancelled',
      cancelledBy: user.uid,
      cancelledAt: serverTimestamp(),
      ...(normalizedReason ? { cancellationReason: normalizedReason } : {}),
      updatedAt: serverTimestamp(),
    })
  })
}

export async function acceptBooking(bookingId) {
  const user = requireCurrentUser()
  const firestore = requireFirestore()
  const validBookingId = requireDocumentId(bookingId, 'bookingId')
  const bookingRef = doc(firestore, 'bookings', validBookingId)
  const privateContactRef = doc(
    firestore,
    'bookings',
    validBookingId,
    'privateContact',
    'contact',
  )
  const providerPrivateRef = doc(firestore, 'providerPrivate', user.uid)

  await runTransaction(firestore, async (transaction) => {
    const [bookingSnapshot, privateProfileSnapshot] = await Promise.all([
      transaction.get(bookingRef),
      transaction.get(providerPrivateRef),
    ])

    if (!bookingSnapshot.exists()) {
      throw createBookingError('booking/not-found', 'This booking could not be found.')
    }
    const booking = bookingSnapshot.data()
    if (booking.providerId !== user.uid) {
      throw createBookingError(
        'booking/not-assigned-provider',
        'Only the assigned provider can accept this booking.',
      )
    }
    if (booking.status !== 'pending') {
      throw createBookingError(
        'booking/invalid-transition',
        'Only pending bookings can be accepted.',
      )
    }
    if (!privateProfileSnapshot.exists()) {
      throw createBookingError(
        'booking/provider-phone-unavailable',
        'Complete your private provider profile before accepting bookings.',
      )
    }
    const providerPhone = privateProfileSnapshot.data().phone
    if (
      typeof providerPhone !== 'string'
      || providerPhone.trim().length < 7
      || providerPhone.trim().length > 30
    ) {
      throw createBookingError(
        'booking/provider-phone-unavailable',
        'Your private provider phone number is invalid.',
      )
    }
    transaction.update(bookingRef, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    })
    transaction.set(privateContactRef, {
      providerId: user.uid,
      providerPhone,
      sharedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}

export async function rejectBooking(bookingId) {
  return transitionBooking(bookingId, 'pending', 'rejected')
}

export async function startBooking(bookingId) {
  return transitionBooking(bookingId, 'accepted', 'in_progress')
}

export async function completeBooking(bookingId) {
  return transitionBooking(bookingId, 'in_progress', 'completed')
}

export async function fetchBookingContact(bookingId) {
  requireCurrentUser()
  const firestore = requireFirestore()
  const validBookingId = requireDocumentId(bookingId, 'bookingId')
  const contactRef = doc(
    firestore,
    'bookings',
    validBookingId,
    'privateContact',
    'contact',
  )
  const contactSnapshot = await getDoc(contactRef)
  if (!contactSnapshot.exists()) return null

  const contact = contactSnapshot.data()
  if (
    typeof contact.providerId !== 'string'
    || typeof contact.providerPhone !== 'string'
    || contact.providerPhone.trim().length < 7
    || contact.providerPhone.trim().length > 30
    || !(contact.sharedAt instanceof Timestamp)
    || !(contact.updatedAt instanceof Timestamp)
  ) {
    throw createBookingError(
      'booking/invalid-contact',
      'The private booking contact record is invalid.',
    )
  }

  return {
    providerId: contact.providerId,
    providerPhone: contact.providerPhone,
    sharedAt: contact.sharedAt,
    updatedAt: contact.updatedAt,
  }
}
