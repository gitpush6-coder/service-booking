import {
  Timestamp,
  collection,
  deleteField,
  doc,
  endAt,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  startAt,
  updateDoc,
  where,
} from 'firebase/firestore'
import { firebaseConfigError } from '../firebase/config.js'
import { db } from '../firebase/firestore.js'

const ADMIN_PAGE_SIZE = 10

function getFirestore() {
  if (!db) {
    throw new Error(firebaseConfigError ?? 'Firestore is not configured.')
  }

  return db
}

export function mapAdminCustomer(snapshot) {
  const data = snapshot.data()
  if (data.uid !== snapshot.id || data.role !== 'customer') {
    const error = new Error(
      `Customer profile "${snapshot.id}" has an invalid UID or role.`,
    )
    error.code = 'admin/invalid-customer-profile'
    throw error
  }

  return {
    id: snapshot.id,
    fullName: typeof data.fullName === 'string' && data.fullName.trim()
      ? data.fullName
      : '—',
    email: typeof data.email === 'string' && data.email.trim()
      ? data.email
      : '—',
    role: data.role,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
  }
}

function mapProviderProfile(snapshot) {
  const data = snapshot.data()
  if (
    data.providerId !== snapshot.id
    || typeof data.businessName !== 'string'
    || typeof data.description !== 'string'
    || typeof data.city !== 'string'
    || typeof data.state !== 'string'
    || typeof data.isActive !== 'boolean'
    || typeof data.isVerified !== 'boolean'
  ) {
    throw new Error(`Provider profile "${snapshot.id}" does not match the public schema.`)
  }

  return {
    id: snapshot.id,
    businessName: data.businessName,
    description: data.description,
    city: data.city,
    state: data.state,
    isActive: data.isActive,
    isVerified: data.isVerified,
  }
}

function mapCategory(snapshot) {
  const data = snapshot.data()
  if (
    data.slug !== snapshot.id
    || typeof data.name !== 'string'
    || typeof data.description !== 'string'
    || typeof data.isActive !== 'boolean'
    || !Number.isInteger(data.sortOrder)
    || data.sortOrder < 0
    || (data.imageUrl !== undefined && typeof data.imageUrl !== 'string')
  ) {
    throw new Error(`Category "${snapshot.id}" does not match the approved schema.`)
  }

  return {
    id: snapshot.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    imageUrl: data.imageUrl,
    isActive: data.isActive,
    sortOrder: data.sortOrder,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
  }
}

function mapService(snapshot) {
  const data = snapshot.data()
  if (
    typeof data.name !== 'string'
    || typeof data.slug !== 'string'
    || typeof data.categoryId !== 'string'
    || typeof data.description !== 'string'
    || !Number.isInteger(data.basePrice)
    || data.basePrice < 0
    || data.currency !== 'INR'
    || !Number.isInteger(data.duration)
    || data.duration <= 0
    || typeof data.isActive !== 'boolean'
    || (data.imageUrl !== undefined && typeof data.imageUrl !== 'string')
  ) {
    throw new Error(`Service "${snapshot.id}" does not match the approved catalog schema.`)
  }

  return {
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
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
  }
}

async function fetchPage(collectionName, {
  cursor,
  search = '',
  orderField,
  pageSize = ADMIN_PAGE_SIZE,
  filters = [],
  mapDocument,
}) {
  const firestore = getFirestore()
  const constraints = [...filters, orderBy(orderField)]

  if (cursor) {
    constraints.push(startAfter(cursor))
  } else if (search) {
    constraints.push(startAt(search))
  }
  if (search) {
    constraints.push(endAt(`${search}\uf8ff`))
  }
  constraints.push(limit(pageSize + 1))

  const snapshot = await getDocs(query(collection(firestore, collectionName), ...constraints))
  const pageDocuments = snapshot.docs.slice(0, pageSize)

  return {
    items: pageDocuments.map(mapDocument),
    hasMore: snapshot.docs.length > pageSize,
    nextCursor: snapshot.docs.length > pageSize
      ? pageDocuments[pageDocuments.length - 1]
      : null,
  }
}

function countResult(result) {
  return result.status === 'fulfilled'
    ? { count: result.value.data().count, error: null }
    : { count: null, error: result.reason?.code ?? 'unknown' }
}

export async function fetchAdminOverviewCounts() {
  const firestore = getFirestore()
  const results = await Promise.allSettled([
    getCountFromServer(query(
      collection(firestore, 'users'),
      where('role', '==', 'customer'),
    )),
    getCountFromServer(query(collection(firestore, 'providerProfiles'))),
    getCountFromServer(query(collection(firestore, 'categories'))),
    getCountFromServer(query(collection(firestore, 'services'))),
  ])

  return {
    customers: countResult(results[0]),
    providers: countResult(results[1]),
    categories: countResult(results[2]),
    services: countResult(results[3]),
  }
}

export function fetchAdminCustomersPage({ cursor, search }) {
  return fetchPage('users', {
    cursor,
    search,
    orderField: 'fullName',
    filters: [where('role', '==', 'customer')],
    mapDocument: mapAdminCustomer,
  }).catch((error) => {
    console.error('Failed to load the admin customer page.', {
      code: error?.code,
      message: error?.message,
    })
    throw error
  })
}

export function fetchAdminProvidersPage({ cursor, search }) {
  return fetchPage('providerProfiles', {
    cursor,
    search,
    orderField: 'businessName',
    mapDocument: mapProviderProfile,
  })
}

export function fetchAdminCategoriesPage({ cursor, search }) {
  return fetchPage('categories', {
    cursor,
    search,
    orderField: search ? 'name' : 'sortOrder',
    mapDocument: mapCategory,
  })
}

export function fetchAdminServicesPage({ cursor, search }) {
  return fetchPage('services', {
    cursor,
    search,
    orderField: 'name',
    mapDocument: mapService,
  })
}

export async function fetchAdminCategoryOptions() {
  const snapshot = await getDocs(query(
    collection(getFirestore(), 'categories'),
    orderBy('sortOrder'),
  ))

  return snapshot.docs.map(mapCategory).map(({ id, name, isActive }) => ({
    id,
    name,
    isActive,
  }))
}

export async function createAdminCategory({ slug, name, description, imageUrl, sortOrder }) {
  const firestore = getFirestore()
  const categoryId = slug.trim()
  const category = {
    name: name.trim(),
    slug: categoryId,
    description: description.trim(),
    isActive: true,
    sortOrder,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  if (imageUrl.trim()) category.imageUrl = imageUrl.trim()
  await setDoc(doc(firestore, 'categories', categoryId), category)
}

export async function updateAdminCategory(categoryId, {
  name,
  description,
  imageUrl,
  sortOrder,
}) {
  const updates = {
    name: name.trim(),
    description: description.trim(),
    sortOrder,
    updatedAt: serverTimestamp(),
    imageUrl: imageUrl.trim() ? imageUrl.trim() : deleteField(),
  }

  await updateDoc(doc(getFirestore(), 'categories', categoryId), updates)
}

export async function setAdminCategoryActive(categoryId, isActive) {
  await updateDoc(doc(getFirestore(), 'categories', categoryId), {
    isActive,
    updatedAt: serverTimestamp(),
  })
}

export async function createAdminService({
  slug,
  name,
  categoryId,
  description,
  basePrice,
  duration,
  imageUrl,
}) {
  const firestore = getFirestore()
  const serviceSlug = slug.trim()
  const existingSlug = await getDocs(query(
    collection(firestore, 'services'),
    where('slug', '==', serviceSlug),
    limit(1),
  ))
  if (!existingSlug.empty) {
    const error = new Error('A service with this slug already exists.')
    error.code = 'admin/duplicate-service-slug'
    throw error
  }

  const service = {
    name: name.trim(),
    slug: serviceSlug,
    categoryId,
    description: description.trim(),
    basePrice,
    currency: 'INR',
    duration,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  if (imageUrl.trim()) service.imageUrl = imageUrl.trim()

  await setDoc(doc(firestore, 'services', serviceSlug), service)
}

export async function updateAdminService(serviceId, {
  name,
  categoryId,
  description,
  basePrice,
  duration,
  imageUrl,
}) {
  const updates = {
    name: name.trim(),
    categoryId,
    description: description.trim(),
    basePrice,
    duration,
    updatedAt: serverTimestamp(),
    imageUrl: imageUrl.trim() ? imageUrl.trim() : deleteField(),
  }

  await updateDoc(doc(getFirestore(), 'services', serviceId), updates)
}

export async function setAdminServiceActive(serviceId, isActive) {
  await updateDoc(doc(getFirestore(), 'services', serviceId), {
    isActive,
    updatedAt: serverTimestamp(),
  })
}
