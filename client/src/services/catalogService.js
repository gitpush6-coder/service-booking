import {
  Timestamp,
  collection,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore'
import { firebaseConfigError } from '../firebase/config.js'
import { db } from '../firebase/firestore.js'
import { isValidUnsplashImageUrl } from '../utils/unsplashImageUrl.js'

function getFirestore() {
  if (!db) {
    throw new Error(firebaseConfigError ?? 'Firestore is not configured.')
  }

  return db
}

function mapCategory(snapshot) {
  const data = snapshot.data()
  const category = {
    id: snapshot.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    imageUrl: data.imageUrl,
    isActive: data.isActive,
    sortOrder: data.sortOrder,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }

  if (
    category.isActive !== true
    || category.slug !== snapshot.id
    || typeof category.name !== 'string'
    || typeof category.description !== 'string'
    || (category.imageUrl !== undefined && typeof category.imageUrl !== 'string')
    || !Number.isInteger(category.sortOrder)
    || category.sortOrder < 0
    || !(category.createdAt instanceof Timestamp)
    || !(category.updatedAt instanceof Timestamp)
  ) {
    throw new Error(`Active category "${snapshot.id}" does not match the catalog schema.`)
  }

  return category
}

function mapService(snapshot) {
  const data = snapshot.data()
  const service = {
    id: snapshot.id,
    name: data.name,
    slug: data.slug,
    categoryId: data.categoryId,
    description: data.description,
    basePrice: data.basePrice,
    currency: data.currency,
    duration: data.duration,
    imageUrl: data.imageUrl,
    isActive: data.isActive,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }

  if (
    service.isActive !== true
    || typeof service.name !== 'string'
    || typeof service.slug !== 'string'
    || typeof service.categoryId !== 'string'
    || typeof service.description !== 'string'
    || !Number.isInteger(service.basePrice)
    || service.basePrice < 0
    || service.currency !== 'INR'
    || !Number.isInteger(service.duration)
    || service.duration <= 0
    || (service.imageUrl !== undefined && typeof service.imageUrl !== 'string')
    || !(service.createdAt instanceof Timestamp)
    || !(service.updatedAt instanceof Timestamp)
  ) {
    throw new Error(`Active service "${snapshot.id}" does not match the catalog schema.`)
  }

  return service
}

function mapActiveProviderProfile(snapshot) {
  const data = snapshot.data()
  const profile = {
    providerId: data.providerId,
    businessName: data.businessName,
    city: data.city,
    state: data.state,
    isActive: data.isActive,
  }

  if (
    profile.providerId !== snapshot.id
    || typeof profile.businessName !== 'string'
    || typeof profile.city !== 'string'
    || typeof profile.state !== 'string'
    || profile.isActive !== true
  ) {
    throw new Error('An active provider profile does not match the public profile schema.')
  }

  return profile
}

function mapAvailableProviderOffer(snapshot, providerProfile, service) {
  const data = snapshot.data()
  const offer = {
    id: snapshot.id,
    providerId: data.providerId,
    serviceId: data.serviceId,
    customPrice: data.customPrice,
    currency: data.currency,
    isAvailable: data.isAvailable,
  }

  if (
    offer.providerId !== providerProfile.providerId
    || offer.serviceId !== service.id
    || offer.id !== `${offer.providerId}~${offer.serviceId}`
    || !Number.isInteger(offer.customPrice)
    || offer.customPrice < 0
    || typeof offer.currency !== 'string'
    || !/^[A-Z]{3}$/.test(offer.currency)
    || offer.currency !== service.currency
    || offer.isAvailable !== true
  ) {
    throw new Error('A public provider offer does not match the provider service schema.')
  }

  return {
    providerId: providerProfile.providerId,
    businessName: providerProfile.businessName,
    city: providerProfile.city,
    state: providerProfile.state,
    ...(isValidUnsplashImageUrl(data.imageUrl) ? { imageUrl: data.imageUrl } : {}),
    customPrice: offer.customPrice,
    currency: offer.currency,
    isAvailable: offer.isAvailable,
  }
}

export async function fetchActiveCategories() {
  const categoriesQuery = query(
    collection(getFirestore(), 'categories'),
    where('isActive', '==', true),
    orderBy('sortOrder', 'asc'),
  )
  const snapshot = await getDocs(categoriesQuery)

  return snapshot.docs.map(mapCategory)
}

export async function fetchActiveServices() {
  const servicesQuery = query(
    collection(getFirestore(), 'services'),
    where('isActive', '==', true),
  )
  const snapshot = await getDocs(servicesQuery)

  return snapshot.docs
    .map(mapService)
    .sort((first, second) => first.name.localeCompare(second.name))
}

export async function fetchActiveServiceById(serviceId) {
  if (typeof serviceId !== 'string' || !serviceId.trim()) {
    return null
  }

  const serviceQuery = query(
    collection(getFirestore(), 'services'),
    where('isActive', '==', true),
    where(documentId(), '==', serviceId),
    limit(1),
  )
  const snapshot = await getDocs(serviceQuery)

  if (snapshot.empty) {
    return null
  }

  return mapService(snapshot.docs[0])
}

export async function fetchAvailableProviderOffers(service) {
  if (
    !service
    || typeof service.id !== 'string'
    || !service.id.trim()
    || typeof service.currency !== 'string'
    || !/^[A-Z]{3}$/.test(service.currency)
  ) {
    throw new Error('A valid active service is required to fetch provider offers.')
  }

  const firestore = getFirestore()
  const activeProvidersQuery = query(
    collection(firestore, 'providerProfiles'),
    where('isActive', '==', true),
  )
  const activeProvidersSnapshot = await getDocs(activeProvidersQuery)
  const activeProviders = activeProvidersSnapshot.docs.map(mapActiveProviderProfile)

  const providerOffers = await Promise.all(
    activeProviders.map(async (providerProfile) => {
      const providerListingsQuery = query(
        collection(firestore, 'providerServices'),
        where('providerId', '==', providerProfile.providerId),
        where('serviceId', '==', service.id),
        where('isAvailable', '==', true),
      )
      const providerListingsSnapshot = await getDocs(providerListingsQuery)
      const expectedListingId = `${providerProfile.providerId}~${service.id}`
      const listing = providerListingsSnapshot.docs.find(
        (snapshot) => snapshot.id === expectedListingId,
      )

      return listing
        ? mapAvailableProviderOffer(listing, providerProfile, service)
        : null
    }),
  )

  const offersByProvider = new Map()
  for (const offer of providerOffers) {
    if (offer) {
      offersByProvider.set(offer.providerId, offer)
    }
  }

  return [...offersByProvider.values()]
    .sort((first, second) => first.businessName.localeCompare(second.businessName))
}

export async function fetchAvailableProviderOffer(service, providerId) {
  if (
    !service
    || typeof service.id !== 'string'
    || !service.id.trim()
    || typeof service.currency !== 'string'
    || !/^[A-Z]{3}$/.test(service.currency)
    || typeof providerId !== 'string'
    || !providerId.trim()
  ) {
    throw new Error('A valid active service and provider are required.')
  }

  const firestore = getFirestore()
  const providerProfileQuery = query(
    collection(firestore, 'providerProfiles'),
    where('providerId', '==', providerId),
    where('isActive', '==', true),
    limit(1),
  )
  const providerProfileSnapshot = await getDocs(providerProfileQuery)
  if (providerProfileSnapshot.empty) return null

  const providerProfile = mapActiveProviderProfile(providerProfileSnapshot.docs[0])
  const providerListingsQuery = query(
    collection(firestore, 'providerServices'),
    where('providerId', '==', providerProfile.providerId),
    where('serviceId', '==', service.id),
    where('isAvailable', '==', true),
  )
  const providerListingsSnapshot = await getDocs(providerListingsQuery)
  const expectedListingId = `${providerProfile.providerId}~${service.id}`
  const listing = providerListingsSnapshot.docs.find(
    (snapshot) => snapshot.id === expectedListingId,
  )

  return listing
    ? mapAvailableProviderOffer(listing, providerProfile, service)
    : null
}
