import {
  Timestamp,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { firebaseConfigError } from '../firebase/config.js'
import { db } from '../firebase/firestore.js'
import { isValidUnsplashImageUrl } from '../utils/unsplashImageUrl.js'

function requireFirestore() {
  if (!db) {
    throw new Error(firebaseConfigError ?? 'Firestore is not configured.')
  }

  return db
}

function createProviderError(code) {
  const error = new Error(code)
  error.code = code
  return error
}

function validateProviderId(providerId) {
  if (typeof providerId !== 'string' || !providerId.trim()) {
    throw createProviderError('provider/invalid-id')
  }
}

function validateServiceId(serviceId) {
  if (
    typeof serviceId !== 'string'
    || !serviceId.trim()
    || serviceId.includes('~')
  ) {
    throw createProviderError('provider-service/invalid-service-id')
  }
}

function validateOptionalServiceImageUrl(imageUrl) {
  if (imageUrl === undefined || imageUrl === '') return undefined
  if (!isValidUnsplashImageUrl(imageUrl)) {
    throw createProviderError('provider-service/invalid-image-url')
  }

  return imageUrl
}

function mapProviderProfile(snapshot) {
  const data = snapshot.data()
  const profile = {
    providerId: data.providerId,
    businessName: data.businessName,
    description: data.description,
    profileImageUrl: data.profileImageUrl,
    city: data.city,
    state: data.state,
    isVerified: data.isVerified,
    isActive: data.isActive,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }

  if (
    profile.providerId !== snapshot.id
    || typeof profile.businessName !== 'string'
    || typeof profile.description !== 'string'
    || (profile.profileImageUrl !== undefined && typeof profile.profileImageUrl !== 'string')
    || typeof profile.city !== 'string'
    || typeof profile.state !== 'string'
    || typeof profile.isVerified !== 'boolean'
    || typeof profile.isActive !== 'boolean'
    || !(profile.createdAt instanceof Timestamp)
    || !(profile.updatedAt instanceof Timestamp)
  ) {
    throw createProviderError('provider/profile-invalid')
  }

  return profile
}

function mapProviderPrivateProfile(snapshot) {
  const data = snapshot.data()
  const profile = {
    providerId: data.providerId,
    phone: data.phone,
    address: data.address,
    verificationStatus: data.verificationStatus,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }
  const address = profile.address

  if (
    profile.providerId !== snapshot.id
    || typeof profile.phone !== 'string'
    || !address
    || typeof address !== 'object'
    || typeof address.line1 !== 'string'
    || typeof address.city !== 'string'
    || typeof address.state !== 'string'
    || typeof address.pincode !== 'string'
    || typeof address.country !== 'string'
    || (address.line2 !== undefined && typeof address.line2 !== 'string')
    || !['pending', 'verified', 'rejected'].includes(profile.verificationStatus)
    || !(profile.createdAt instanceof Timestamp)
    || !(profile.updatedAt instanceof Timestamp)
  ) {
    throw createProviderError('provider/private-profile-invalid')
  }

  return profile
}

function mapProviderService(snapshot) {
  const data = snapshot.data()
  const providerService = {
    id: snapshot.id,
    providerId: data.providerId,
    serviceId: data.serviceId,
    customPrice: data.customPrice,
    currency: data.currency,
    description: data.description,
    ...(isValidUnsplashImageUrl(data.imageUrl) ? { imageUrl: data.imageUrl } : {}),
    isAvailable: data.isAvailable,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }

  if (
    typeof providerService.providerId !== 'string'
    || typeof providerService.serviceId !== 'string'
    || providerService.id !== `${providerService.providerId}~${providerService.serviceId}`
    || !Number.isInteger(providerService.customPrice)
    || providerService.customPrice < 0
    || typeof providerService.currency !== 'string'
    || !/^[A-Z]{3}$/.test(providerService.currency)
    || (providerService.description !== undefined && typeof providerService.description !== 'string')
    || typeof providerService.isAvailable !== 'boolean'
    || !(providerService.createdAt instanceof Timestamp)
    || !(providerService.updatedAt instanceof Timestamp)
  ) {
    throw createProviderError('provider-service/invalid')
  }

  return providerService
}

export async function fetchProviderProfile(providerId) {
  validateProviderId(providerId)
  const profileSnapshot = await getDoc(doc(requireFirestore(), 'providerProfiles', providerId))

  return profileSnapshot.exists() ? mapProviderProfile(profileSnapshot) : null
}

export async function fetchProviderPrivateProfile(providerId) {
  validateProviderId(providerId)
  const profileSnapshot = await getDoc(doc(requireFirestore(), 'providerPrivate', providerId))

  return profileSnapshot.exists() ? mapProviderPrivateProfile(profileSnapshot) : null
}

export async function fetchProviderServiceListings(providerId) {
  validateProviderId(providerId)
  const listingsQuery = query(
    collection(requireFirestore(), 'providerServices'),
    where('providerId', '==', providerId),
  )
  const snapshot = await getDocs(listingsQuery)

  return snapshot.docs
    .map(mapProviderService)
    .sort((first, second) => second.updatedAt.toMillis() - first.updatedAt.toMillis())
}

export async function saveProviderBusinessProfile({
  providerId,
  businessName,
  description,
  city,
  state,
  phone,
  address,
}) {
  validateProviderId(providerId)
  const firestore = requireFirestore()
  const publicProfileRef = doc(firestore, 'providerProfiles', providerId)
  const privateProfileRef = doc(firestore, 'providerPrivate', providerId)

  await runTransaction(firestore, async (transaction) => {
    const [publicProfileSnapshot, privateProfileSnapshot] = await Promise.all([
      transaction.get(publicProfileRef),
      transaction.get(privateProfileRef),
    ])
    const timestamp = serverTimestamp()
    const publicProfile = {
      businessName: businessName.trim(),
      description: description.trim(),
      city: city.trim(),
      state: state.trim(),
      updatedAt: timestamp,
    }
    const privateProfile = {
      phone: phone.trim(),
      address: {
        line1: address.line1.trim(),
        ...(address.line2.trim() ? { line2: address.line2.trim() } : {}),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
        country: address.country.trim(),
      },
      updatedAt: timestamp,
    }

    if (!publicProfileSnapshot.exists()) {
      Object.assign(publicProfile, {
        providerId,
        isVerified: false,
        isActive: true,
        createdAt: timestamp,
      })
    }

    if (!privateProfileSnapshot.exists()) {
      Object.assign(privateProfile, {
        providerId,
        verificationStatus: 'pending',
        createdAt: timestamp,
      })
    }

    transaction.set(publicProfileRef, publicProfile, { merge: true })
    transaction.set(privateProfileRef, privateProfile, { merge: true })
  })
}

export async function createProviderServiceListing({
  providerId,
  serviceId,
  customPrice,
  description,
  imageUrl = '',
}) {
  validateProviderId(providerId)
  validateServiceId(serviceId)

  if (!Number.isInteger(customPrice) || customPrice < 0) {
    throw createProviderError('provider-service/invalid-price')
  }
  const validImageUrl = validateOptionalServiceImageUrl(imageUrl)

  const firestore = requireFirestore()
  const listingRef = doc(firestore, 'providerServices', `${providerId}~${serviceId}`)
  const serviceRef = doc(firestore, 'services', serviceId)
  const profileRef = doc(firestore, 'providerProfiles', providerId)

  await runTransaction(firestore, async (transaction) => {
    const [listingSnapshot, serviceSnapshot, profileSnapshot] = await Promise.all([
      transaction.get(listingRef),
      transaction.get(serviceRef),
      transaction.get(profileRef),
    ])

    if (listingSnapshot.exists()) {
      throw createProviderError('provider-service/already-exists')
    }
    if (!serviceSnapshot.exists() || serviceSnapshot.data().isActive !== true) {
      throw createProviderError('provider-service/service-unavailable')
    }
    if (!profileSnapshot.exists() || profileSnapshot.data().isActive !== true) {
      throw createProviderError('provider/profile-inactive')
    }

    const currency = serviceSnapshot.data().currency
    if (typeof currency !== 'string') {
      throw createProviderError('provider-service/invalid-currency')
    }

    transaction.set(listingRef, {
      providerId,
      serviceId,
      customPrice,
      currency,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(validImageUrl ? { imageUrl: validImageUrl } : {}),
      isAvailable: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}

export async function updateProviderServiceListing({
  providerId,
  serviceId,
  customPrice,
  description,
  imageUrl = '',
}) {
  validateProviderId(providerId)
  validateServiceId(serviceId)

  if (!Number.isInteger(customPrice) || customPrice < 0) {
    throw createProviderError('provider-service/invalid-price')
  }
  const validImageUrl = validateOptionalServiceImageUrl(imageUrl)

  const firestore = requireFirestore()
  const listingRef = doc(firestore, 'providerServices', `${providerId}~${serviceId}`)

  await runTransaction(firestore, async (transaction) => {
    const listingSnapshot = await transaction.get(listingRef)
    if (!listingSnapshot.exists() || listingSnapshot.data().providerId !== providerId) {
      throw createProviderError('provider-service/not-found')
    }

    transaction.update(listingRef, {
      customPrice,
      description: description.trim() || '',
      imageUrl: validImageUrl ?? deleteField(),
      updatedAt: serverTimestamp(),
    })
  })
}

export async function setProviderServiceAvailability({
  providerId,
  serviceId,
  isAvailable,
}) {
  validateProviderId(providerId)
  validateServiceId(serviceId)

  if (typeof isAvailable !== 'boolean') {
    throw createProviderError('provider-service/invalid-status')
  }

  const firestore = requireFirestore()
  const listingRef = doc(firestore, 'providerServices', `${providerId}~${serviceId}`)

  await runTransaction(firestore, async (transaction) => {
    const listingSnapshot = await transaction.get(listingRef)
    if (!listingSnapshot.exists() || listingSnapshot.data().providerId !== providerId) {
      throw createProviderError('provider-service/not-found')
    }

    transaction.update(listingRef, {
      isAvailable,
      updatedAt: serverTimestamp(),
    })
  })
}
