import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, test } from 'node:test'
import firebase from 'firebase/compat/app'
import 'firebase/compat/firestore'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { connectFirestoreEmulator } from 'firebase/firestore'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  hasAdminClaim,
  isAdminRouteAuthorized,
  verifyAdminClaim,
} from '../src/utils/adminAuthorization.js'
import { isValidUnsplashImageUrl } from '../src/utils/unsplashImageUrl.js'

const projectId = 'demo-service-booking'
const rules = readFileSync(
  new URL('../../firebase/firestore.rules', import.meta.url),
  'utf8',
)

let testEnvironment
let serviceAuth
let registerUser
let bookingService
let providerService
let catalogService
let mapAdminCustomer
let getAdminErrorMessage
let emulatorUserSequence = 0

before(async () => {
  Object.assign(process.env, {
    VITE_FIREBASE_API_KEY: 'emulator-test-api-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_STORAGE_BUCKET: `${projectId}.appspot.com`,
    VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789',
    VITE_FIREBASE_APP_ID: '1:123456789:web:emulator-test',
  })

  const [
    { auth, db },
    authServiceModule,
    bookingModule,
    providerModule,
    catalogModule,
    adminServiceModule,
    adminErrorsModule,
  ] = await Promise.all([
    import('../src/firebase/config.js'),
    import('../src/services/authService.js'),
    import('../src/services/bookingService.js'),
    import('../src/services/providerService.js'),
    import('../src/services/catalogService.js'),
    import('../src/services/adminService.js'),
    import('../src/utils/adminErrors.js'),
  ])
  if (!auth || !db) {
    throw new Error('Firebase test instances could not be initialized.')
  }

  serviceAuth = auth
  registerUser = authServiceModule.registerUser
  bookingService = bookingModule
  providerService = providerModule
  catalogService = catalogModule
  mapAdminCustomer = adminServiceModule.mapAdminCustomer
  getAdminErrorMessage = adminErrorsModule.getAdminErrorMessage
  connectAuthEmulator(serviceAuth, 'http://127.0.0.1:9099', {
    disableWarnings: true,
  })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)

  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: { rules },
  })
})

after(async () => {
  if (serviceAuth) await signOut(serviceAuth)
  await testEnvironment?.cleanup()
})

beforeEach(async () => {
  await signOut(serviceAuth)
  await testEnvironment.clearFirestore()
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await Promise.all([
      firestore.doc('users/provider-a').set(validUserProfile(
        'provider-a',
        'provider-a@example.test',
        'provider',
      )),
      firestore.doc('users/provider-b').set(validUserProfile(
        'provider-b',
        'provider-b@example.test',
        'provider',
      )),
      firestore.doc('users/customer-a').set(validUserProfile(
        'customer-a',
        'customer-a@example.test',
        'customer',
      )),
      firestore.doc('users/customer-b').set(validUserProfile(
        'customer-b',
        'customer-b@example.test',
        'customer',
      )),
      firestore.doc('users/admin-profile-only').set(validUserProfile(
        'admin-profile-only',
        'admin-profile-only@example.test',
        'admin',
      )),
    ])
  })

})

test('accepts only direct HTTPS Unsplash image URLs', () => {
  assert.equal(
    isValidUnsplashImageUrl('https://images.unsplash.com/photo-1500648767791?auto=format&w=800'),
    true,
  )
  assert.equal(
    isValidUnsplashImageUrl('https://plus.unsplash.com/premium_photo-167088123?auto=format&w=800'),
    true,
  )
  assert.equal(isValidUnsplashImageUrl('http://images.unsplash.com/photo-1500648767791'), false)
  assert.equal(isValidUnsplashImageUrl('https://images.unsplash.com:443/photo-1500648767791'), false)
  assert.equal(isValidUnsplashImageUrl('https://example.com/photo-1500648767791.jpg'), false)
  assert.equal(isValidUnsplashImageUrl('https://unsplash.com/photos/example-photo'), false)
  assert.equal(isValidUnsplashImageUrl('https://plus.unsplash.com/some-page'), false)
  assert.equal(isValidUnsplashImageUrl(' https://images.unsplash.com/photo-1500648767791'), false)
})

async function createServiceUser(role) {
  const email = `${role}-${Date.now()}-${emulatorUserSequence++}@example.test`
  const credential = await createUserWithEmailAndPassword(
    serviceAuth,
    email,
    'Emulator-only-password-123!',
  )
  const providerId = credential.user.uid

  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc(`users/${providerId}`).set({ role })
  })

  return providerId
}

async function setEmulatorFirestoreRules(rules) {
  const response = await fetch(
    `http://127.0.0.1:8080/emulator/v1/projects/${projectId}:securityRules`,
    {
      method: 'PUT',
      body: JSON.stringify({ rules: { files: [{ content: rules }] } }),
    },
  )

  if (!response.ok) {
    throw new Error(`Could not set emulator Firestore rules: ${await response.text()}`)
  }
}

test('registration creates customer and provider profiles through the shared service', async () => {
  for (const role of ['customer', 'provider']) {
    const email = `registration-${role}-${Date.now()}-${emulatorUserSequence++}@example.test`
    const result = await registerUser({
      fullName: 'Emulator Registration',
      email,
      password: 'Emulator-only-password-123!',
      role,
    })

    assert.equal(result.profile.uid, result.user.uid)
    assert.equal(result.profile.email, email)
    assert.equal(result.profile.role, role)
    await deleteUser(result.user)
  }
})

test('registration removes only its newly created Auth account when profile creation fails', async () => {
  const email = `registration-failure-${Date.now()}-${emulatorUserSequence++}@example.test`
  const registration = {
    fullName: 'Emulator Registration',
    email,
    password: 'Emulator-only-password-123!',
    role: 'customer',
  }
  const deniedRules = `
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        match /{document=**} {
          allow read, write: if false;
        }
      }
    }
  `

  await setEmulatorFirestoreRules(deniedRules)
  try {
    await assert.rejects(
      registerUser(registration),
      (error) => error.code === 'auth/profile-setup-failed',
    )
  } finally {
    await setEmulatorFirestoreRules(rules)
  }

  assert.equal(serviceAuth.currentUser, null)
  const retry = await registerUser(registration)
  assert.equal(retry.profile.email, email)
  assert.equal(retry.profile.role, 'customer')
  await deleteUser(retry.user)
})

test('duplicate registration does not delete the existing Auth account', async () => {
  const email = `existing-account-${Date.now()}-${emulatorUserSequence++}@example.test`
  const password = 'Emulator-only-password-123!'
  const existing = await createUserWithEmailAndPassword(serviceAuth, email, password)
  const existingUid = existing.user.uid

  await assert.rejects(
    registerUser({
      fullName: 'Duplicate Registration',
      email,
      password,
      role: 'provider',
    }),
    (error) => error.code === 'auth/email-already-in-use',
  )
  assert.equal(serviceAuth.currentUser?.uid, existingUid)

  await signOut(serviceAuth)
  const signedIn = await signInWithEmailAndPassword(serviceAuth, email, password)
  assert.equal(signedIn.user.uid, existingUid)
  await deleteUser(signedIn.user)
})

async function createServiceProvider() {
  return createServiceUser('provider')
}

async function createServiceCustomer() {
  return createServiceUser('customer')
}

function providerFirestore(uid = 'provider-a') {
  return testEnvironment.authenticatedContext(uid).firestore()
}

function customerFirestore(uid = 'customer-a') {
  return testEnvironment.authenticatedContext(uid).firestore()
}

function publicFirestore() {
  return testEnvironment.unauthenticatedContext().firestore()
}

function validUserProfile(uid, email, role) {
  return {
    uid,
    fullName: 'Emulator Test User',
    email,
    role,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }
}

test('admin customer mapping preserves valid fields and safely handles optional values', () => {
  const createdAt = firebase.firestore.Timestamp.fromDate(
    new Date('2026-11-26T12:00:00.000Z'),
  )
  const mappedCustomer = mapAdminCustomer({
    id: 'customer-a',
    data: () => ({
      uid: 'customer-a',
      fullName: 'adi',
      email: 'aditya@gmail.com',
      role: 'customer',
      createdAt,
    }),
  })

  assert.equal(mappedCustomer.fullName, 'adi')
  assert.equal(mappedCustomer.email, 'aditya@gmail.com')
  assert.equal(mappedCustomer.role, 'customer')
  assert.equal(mappedCustomer.createdAt, createdAt)

  const incompleteCustomer = mapAdminCustomer({
    id: 'customer-b',
    data: () => ({ uid: 'customer-b', role: 'customer' }),
  })
  assert.equal(incompleteCustomer.fullName, '—')
  assert.equal(incompleteCustomer.email, '—')
  assert.equal(incompleteCustomer.createdAt, null)
})

test('admin customer mapping rejects invalid UID or role and explains index errors', () => {
  assert.throws(
    () => mapAdminCustomer({
      id: 'customer-a',
      data: () => ({ uid: 'other-user', role: 'customer' }),
    }),
    { code: 'admin/invalid-customer-profile' },
  )
  assert.throws(
    () => mapAdminCustomer({
      id: 'customer-a',
      data: () => ({ uid: 'customer-a', role: 'provider' }),
    }),
    { code: 'admin/invalid-customer-profile' },
  )
  assert.match(
    getAdminErrorMessage({ code: 'admin/invalid-customer-profile' }),
    /invalid UID or role/,
  )
  assert.match(
    getAdminErrorMessage({ code: 'failed-precondition' }),
    /required index is enabled/,
  )
})

function validCategory(categoryId, overrides = {}) {
  const timestamp = firebase.firestore.Timestamp.fromDate(
    new Date('2026-01-01T00:00:00.000Z'),
  )
  return {
    name: 'Home Cleaning',
    slug: categoryId,
    description: 'Cleaning services for residential customers.',
    imageUrl: 'https://images.example.test/category.png',
    isActive: true,
    sortOrder: 10,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

function validGlobalService(serviceId, overrides = {}) {
  const timestamp = firebase.firestore.Timestamp.fromDate(
    new Date('2026-01-01T00:00:00.000Z'),
  )
  return {
    name: 'Deep Home Cleaning',
    slug: serviceId,
    categoryId: 'home-cleaning',
    description: 'A detailed clean for residential spaces.',
    basePrice: 149900,
    currency: 'INR',
    duration: 120,
    imageUrl: 'https://images.example.test/service.png',
    isActive: true,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

async function seedAdminManagementData() {
  const timestamp = firebase.firestore.Timestamp.fromDate(
    new Date('2026-01-01T00:00:00.000Z'),
  )
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await Promise.all([
      firestore.doc('providerProfiles/provider-a').set({
        providerId: 'provider-a',
        businessName: 'Active Test Provider',
        description: 'Public provider profile for emulator testing.',
        city: 'Pune',
        state: 'Maharashtra',
        isVerified: false,
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
      firestore.doc('providerProfiles/provider-b').set({
        providerId: 'provider-b',
        businessName: 'Inactive Test Provider',
        description: 'Inactive public profile for emulator testing.',
        city: 'Mumbai',
        state: 'Maharashtra',
        isVerified: false,
        isActive: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
      firestore.doc('categories/home-cleaning').set(validCategory('home-cleaning')),
      firestore.doc('categories/plumbing').set(validCategory('plumbing', {
        name: 'Plumbing',
        description: 'Plumbing services for residential customers.',
        isActive: false,
      })),
      firestore.doc('services/deep-home-cleaning').set(
        validGlobalService('deep-home-cleaning'),
      ),
      firestore.doc('services/plumbing-repair').set(
        validGlobalService('plumbing-repair', {
          name: 'Plumbing Repair',
          categoryId: 'plumbing',
          isActive: false,
        }),
      ),
    ])
  })
}

function claimedAdminFirestore(uid = 'claimed-admin') {
  return testEnvironment.authenticatedContext(uid, { admin: true }).firestore()
}

test('only the exact boolean admin token claim is recognized by the client', () => {
  assert.equal(hasAdminClaim({ claims: { admin: true } }), true)
  assert.equal(hasAdminClaim({ claims: { admin: false } }), false)
  assert.equal(hasAdminClaim({ claims: { admin: 'true' } }), false)
  assert.equal(hasAdminClaim({ claims: {} }), false)
  assert.equal(hasAdminClaim(null), false)
})

test('admin route access requires a successfully verified true claim', () => {
  assert.equal(isAdminRouteAuthorized(true, 'ready'), true)
  for (const role of ['customer', 'provider', 'admin']) {
    assert.equal(
      isAdminRouteAuthorized(false, 'ready'),
      false,
      `${role} profile without the claim remains denied`,
    )
  }
  assert.equal(isAdminRouteAuthorized(true, 'loading'), false)
  assert.equal(isAdminRouteAuthorized(true, 'error'), false)
  assert.equal(isAdminRouteAuthorized(true, 'unauthenticated'), false)
})

test('custom claim verification recognizes only an exact true claim', async () => {
  const user = { uid: 'emulator-admin' }
  const readToken = async () => ({ claims: { admin: true } })

  assert.deepEqual(await verifyAdminClaim(user, false, readToken), {
    isAdmin: true,
    status: 'ready',
    error: null,
  })
  assert.equal(
    (await verifyAdminClaim(user, false, async () => ({ claims: { admin: 'true' } }))).isAdmin,
    false,
  )
})

test('missing token claims never grant admin authorization', async () => {
  const user = { uid: 'emulator-customer' }
  const missingClaimRead = await verifyAdminClaim(
    user,
    false,
    async () => ({ claims: {} }),
  )

  assert.equal(missingClaimRead.isAdmin, false)
  assert.equal(isAdminRouteAuthorized(missingClaimRead.isAdmin, missingClaimRead.status), false)
})

test('forced token refresh re-reads and updates the admin claim', async () => {
  const user = { uid: 'emulator-admin' }
  let tokenClaims = {}
  const forceRefreshArguments = []
  const readToken = async (_user, forceRefresh) => {
    forceRefreshArguments.push(forceRefresh)
    return { claims: tokenClaims }
  }

  const beforeGrant = await verifyAdminClaim(user, false, readToken)
  tokenClaims = { admin: true }
  const afterGrant = await verifyAdminClaim(user, true, readToken)
  tokenClaims = {}
  const afterRevocation = await verifyAdminClaim(user, true, readToken)

  assert.equal(beforeGrant.isAdmin, false)
  assert.equal(afterGrant.isAdmin, true)
  assert.equal(afterRevocation.isAdmin, false)
  assert.deepEqual(forceRefreshArguments, [false, true, true])
})

test('token verification errors fail closed and cannot authorize the admin route', async () => {
  const authError = new Error('Emulator token verification failed.')
  const verification = await verifyAdminClaim(
    { uid: 'emulator-admin' },
    true,
    async () => {
      throw authError
    },
  )

  assert.equal(verification.isAdmin, false)
  assert.equal(verification.status, 'error')
  assert.equal(verification.error, authError)
  assert.equal(isAdminRouteAuthorized(verification.isAdmin, verification.status), false)
})

test('customer and provider profile creation remains available without admin claims', async () => {
  const customerUid = 'new-customer'
  const customerEmail = 'new-customer@example.test'
  const providerUid = 'new-provider'
  const providerEmail = 'new-provider@example.test'

  await assertSucceeds(
    testEnvironment.authenticatedContext(customerUid, { email: customerEmail })
      .firestore()
      .doc(`users/${customerUid}`)
      .set(validUserProfile(customerUid, customerEmail, 'customer')),
  )
  await assertSucceeds(
    testEnvironment.authenticatedContext(providerUid, { email: providerEmail })
      .firestore()
      .doc(`users/${providerUid}`)
      .set(validUserProfile(providerUid, providerEmail, 'provider')),
  )
  await assertFails(
    testEnvironment.authenticatedContext('public-admin-role', {
      email: 'public-admin-role@example.test',
    })
      .firestore()
      .doc('users/public-admin-role')
      .set(validUserProfile(
        'public-admin-role',
        'public-admin-role@example.test',
        'admin',
      )),
  )
})

test('claimed admins can read customer profiles and list only customer users', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()

  const customerProfile = await assertSucceeds(
    firestore.doc('users/customer-a').get(),
  )
  const customers = await assertSucceeds(
    firestore.collection('users').where('role', '==', 'customer').get(),
  )

  assert.equal(customerProfile.data().email, 'customer-a@example.test')
  assert.deepEqual(
    customers.docs.map((document) => document.id).sort(),
    ['customer-a', 'customer-b'],
  )
  await assertFails(firestore.collection('users').get())
  await assertFails(firestore.doc('users/provider-a').get())
  await assertFails(publicFirestore().collection('users').get())
  await assertFails(customerFirestore().collection('users').get())
  await assertFails(providerFirestore().collection('users').get())
})

test('claimed admins cannot create, update or delete user profiles', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()

  await assertFails(firestore.doc('users/customer-a').update({
    fullName: 'Changed by admin',
  }))
  await assertFails(firestore.doc('users/customer-a').delete())
  await assertFails(firestore.doc('users/claimed-admin').set(
    validUserProfile(
      'claimed-admin',
      'claimed-admin@example.test',
      'customer',
    ),
  ))
})

test('claimed admins can read and list active and inactive provider profiles only', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()
  const inactiveProfile = await assertSucceeds(
    firestore.doc('providerProfiles/provider-b').get(),
  )
  const profiles = await assertSucceeds(
    firestore.collection('providerProfiles').get(),
  )

  assert.equal(inactiveProfile.data().isActive, false)
  assert.equal(profiles.size, 2)
  await assertFails(publicFirestore().doc('providerProfiles/provider-b').get())
  await assertFails(firestore.doc('providerProfiles/provider-b').update({
    isActive: true,
  }))
  await assertFails(firestore.doc('providerProfiles/provider-b').delete())
})

test('claimed admins can read and list inactive categories', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()
  const inactiveCategory = await assertSucceeds(
    firestore.doc('categories/plumbing').get(),
  )
  const categories = await assertSucceeds(firestore.collection('categories').get())

  assert.equal(inactiveCategory.data().isActive, false)
  assert.equal(categories.size, 2)
  await assertSucceeds(publicFirestore().doc('categories/home-cleaning').get())
  await assertFails(publicFirestore().doc('categories/plumbing').get())
})

test('claimed admins can create and update schema-valid categories but cannot delete', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()
  const newCategory = firestore.doc('categories/window-cleaning')
  const categoryData = {
    ...validCategory('window-cleaning', {
      name: 'Window Cleaning',
      description: 'Interior and exterior window cleaning.',
    }),
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }

  await assertSucceeds(newCategory.set(categoryData))
  await assertSucceeds(firestore.doc('categories/home-cleaning').update({
    isActive: false,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
  await assertFails(newCategory.delete())
  await assertFails(firestore.doc('categories/invalid-category').set({
    ...categoryData,
    slug: 'invalid-category',
    internalNotes: 'not in the approved schema',
  }))
})

test('claimed admins can read and list inactive services', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()
  const inactiveService = await assertSucceeds(
    firestore.doc('services/plumbing-repair').get(),
  )
  const services = await assertSucceeds(firestore.collection('services').get())

  assert.equal(inactiveService.data().isActive, false)
  assert.equal(services.size, 2)
  await assertSucceeds(publicFirestore().doc('services/deep-home-cleaning').get())
  await assertFails(publicFirestore().doc('services/plumbing-repair').get())
})

test('claimed admins can create and update schema-valid services but cannot delete', async () => {
  await seedAdminManagementData()
  const firestore = claimedAdminFirestore()
  const newService = firestore.doc('services/window-cleaning')
  const serviceData = {
    ...validGlobalService('window-cleaning', {
      name: 'Window Cleaning',
      description: 'Interior and exterior window cleaning.',
    }),
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }

  await assertSucceeds(newService.set(serviceData))
  await assertSucceeds(firestore.doc('services/deep-home-cleaning').update({
    isActive: false,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
  await assertFails(newService.delete())
  await assertFails(firestore.doc('services/invalid-service').set({
    ...serviceData,
    categoryId: 'missing-category',
    slug: 'invalid-service',
  }))
  await assertFails(firestore.doc('services/extra-field-service').set({
    ...serviceData,
    slug: 'extra-field-service',
    extraField: true,
  }))
})

test('unclaimed users and role-only admins cannot use admin permissions', async () => {
  await seedAdminManagementData()
  const contexts = [
    customerFirestore(),
    providerFirestore(),
    testEnvironment.authenticatedContext('admin-profile-only').firestore(),
  ]

  for (const firestore of contexts) {
    await assertFails(
      firestore.collection('users').where('role', '==', 'customer').get(),
    )
    await assertFails(firestore.doc('providerProfiles/provider-b').get())
    await assertFails(firestore.doc('categories/plumbing').get())
    await assertFails(firestore.doc('services/plumbing-repair').get())
    await assertFails(firestore.doc('categories/new-category').set({
      ...validCategory('new-category'),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }))
    await assertFails(firestore.doc('services/new-service').set({
      ...validGlobalService('new-service'),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }))
  }
})

test('admin claims do not grant access to provider private data or booking contacts', async () => {
  // These private paths remain denied despite the admin claim.
  await seedBooking({ status: 'accepted' })
  await seedPrivateContact()
  const adminClaimFirestore = claimedAdminFirestore()
  const adminProfileOnlyFirestore = testEnvironment
    .authenticatedContext('admin-profile-only')
    .firestore()
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc('providerPrivate/provider-a').set({
      providerId: 'provider-a',
      phone: '+911234567890',
      address: {
        line1: 'Private Test Address',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
        country: 'India',
      },
      verificationStatus: 'pending',
      createdAt: firebase.firestore.Timestamp.fromDate(new Date('2026-01-01T00:00:00.000Z')),
      updatedAt: firebase.firestore.Timestamp.fromDate(new Date('2026-01-01T00:00:00.000Z')),
    })
  })
  const providerPrivatePath = 'providerPrivate/provider-a'
  const bookingContactPath = 'bookings/booking-a/privateContact/contact'

  await assertFails(publicFirestore().doc(providerPrivatePath).get())
  await assertFails(customerFirestore().doc(providerPrivatePath).get())
  await assertFails(providerFirestore('provider-b').doc(providerPrivatePath).get())
  await assertFails(adminProfileOnlyFirestore.doc(providerPrivatePath).get())
  await assertFails(adminClaimFirestore.doc(providerPrivatePath).get())
  await assertFails(adminClaimFirestore.collection('providerPrivate').get())

  await assertFails(publicFirestore().doc(bookingContactPath).get())
  await assertFails(customerFirestore('customer-b').doc(bookingContactPath).get())
  await assertFails(providerFirestore('provider-b').doc(bookingContactPath).get())
  await assertFails(adminProfileOnlyFirestore.doc(bookingContactPath).get())
  await assertFails(adminClaimFirestore.doc(bookingContactPath).get())
  await assertFails(adminClaimFirestore.collection('bookings/booking-a/privateContact').get())
})

test('admin claims do not inherit provider-owned private access or write permissions', async () => {
  await seedAdminManagementData()
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc('providerPrivate/provider-a').set({
      providerId: 'provider-a',
      phone: '+911234567890',
    })
  })

  const providerAdminFirestore = testEnvironment
    .authenticatedContext('provider-a', { admin: true })
    .firestore()

  await assertSucceeds(providerAdminFirestore.doc('providerProfiles/provider-b').get())
  await assertFails(providerAdminFirestore.doc('providerPrivate/provider-a').get())
  await assertFails(providerAdminFirestore.doc('providerProfiles/provider-a').update({
    businessName: 'Changed by admin',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
})

test('claimed admins cannot read or list individual booking documents', async () => {
  await seedBooking({ status: 'accepted' })
  const firestore = claimedAdminFirestore()

  await assertFails(firestore.doc('bookings/booking-a').get())
  await assertFails(firestore.collection('bookings').get())
  await assertFails(firestore.collection('bookings')
    .where('status', '==', 'accepted')
    .get())
})

function validListing(providerId, serviceId, overrides = {}) {
  const timestamp = firebase.firestore.Timestamp.fromDate(
    new Date('2026-01-01T00:00:00.000Z'),
  )
  return {
    providerId,
    serviceId,
    customPrice: 2500,
    currency: 'INR',
    isAvailable: true,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

async function seedProviderAndService({
  providerId = 'provider-a',
  serviceId = 'service-a',
  providerActive = true,
  serviceActive = true,
} = {}) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await Promise.all([
      firestore.doc(`providerProfiles/${providerId}`).set({ isActive: providerActive }),
      firestore.doc(`services/${serviceId}`).set({
        isActive: serviceActive,
        currency: 'INR',
      }),
    ])
  })
}

async function seedListing({
  providerId = 'provider-a',
  serviceId = 'service-a',
  documentId = `${providerId}~${serviceId}`,
  isAvailable = true,
} = {}) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore()
      .doc(`providerServices/${documentId}`)
      .set(validListing(providerId, serviceId, { isAvailable }))
  })
}

function validBooking(customerId = 'customer-a', overrides = {}) {
  const timestamp = firebase.firestore.Timestamp.fromDate(
    new Date(Date.now() - 60_000),
  )
  return {
    customerId,
    providerId: 'provider-a',
    serviceId: 'service-a',
    providerServiceId: 'provider-a~service-a',
    scheduledAt: firebase.firestore.Timestamp.fromDate(
      new Date(Date.now() + 24 * 60 * 60 * 1000),
    ),
    timeZone: 'Asia/Kolkata',
    address: {
      line1: '10 Test Street',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
    },
    serviceSnapshot: {
      serviceName: 'Test Service',
      providerBusinessName: 'Test Business',
      durationMinutes: 60,
      description: 'A test service.',
    },
    priceSnapshot: {
      amountMinor: 2500,
      currency: 'INR',
      pricingBasis: 'fixed',
    },
    status: 'pending',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

async function seedBookingReferences({
  providerActive = true,
  serviceActive = true,
  isAvailable = true,
} = {}) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await Promise.all([
      firestore.doc('providerProfiles/provider-a').set({
        providerId: 'provider-a',
        businessName: 'Test Business',
        isActive: providerActive,
      }),
      firestore.doc('services/service-a').set({
        name: 'Test Service',
        description: 'A test service.',
        duration: 60,
        currency: 'INR',
        isActive: serviceActive,
      }),
      firestore.doc('providerServices/provider-a~service-a').set({
        ...validListing('provider-a', 'service-a'),
        isAvailable,
      }),
      firestore.doc('providerPrivate/provider-a').set({
        providerId: 'provider-a',
        phone: '+911234567890',
      }),
    ])
  })
}

async function seedBooking({
  bookingId = 'booking-a',
  customerId = 'customer-a',
  status = 'pending',
  updatedAt,
  overrides = {},
} = {}) {
  const booking = validBooking(customerId, {
    status,
    ...(updatedAt ? { updatedAt } : {}),
    ...overrides,
  })
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc(`bookings/${bookingId}`).set(booking)
  })
  return booking
}

async function seedPrivateContact({
  bookingId = 'booking-a',
  providerId = 'provider-a',
  providerPhone = '+911234567890',
} = {}) {
  const timestamp = firebase.firestore.Timestamp.fromDate(new Date())
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore()
      .doc(`bookings/${bookingId}/privateContact/contact`)
      .set({
        providerId,
        providerPhone,
        sharedAt: timestamp,
        updatedAt: timestamp,
      })
  })
}

test('provider dashboard query returns own active and inactive listings', async () => {
  await seedListing({ serviceId: 'service-active', isAvailable: true })
  await seedListing({ serviceId: 'service-inactive', isAvailable: false })

  const listingsQuery = providerFirestore()
    .collection('providerServices')
    .where('providerId', '==', 'provider-a')
  const snapshot = await assertSucceeds(listingsQuery.get())

  assert.equal(snapshot.size, 2)
  assert.deepEqual(
    snapshot.docs.map((listing) => listing.data().isAvailable).sort(),
    [false, true],
  )
})

test('provider cannot read or list another provider private profile', async () => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc('providerPrivate/provider-b').set({
      providerId: 'provider-b',
      phone: 'private-test-value',
    })
  })

  const firestore = providerFirestore('provider-a')
  await assertFails(firestore.doc('providerPrivate/provider-b').get())
  await assertFails(firestore.collection('providerPrivate').get())
})

test('customer cannot read or list provider private profiles', async () => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc('providerPrivate/provider-a').set({
      providerId: 'provider-a',
      phone: 'private-test-value',
    })
  })

  const firestore = customerFirestore()
  await assertFails(firestore.doc('providerPrivate/provider-a').get())
  await assertFails(firestore.collection('providerPrivate').get())
})

test('customer cannot write provider-only documents', async () => {
  const firestore = customerFirestore()
  await assertFails(firestore.doc('providerProfiles/customer-a').set({}))
  await assertFails(firestore.doc('providerPrivate/customer-a').set({}))
  await assertFails(firestore.doc('providerServices/customer-a~service-a').set({}))
})

test('public user can read an available listing when linked records are active', async () => {
  await seedProviderAndService()
  await seedListing()

  const firestore = publicFirestore()
  const listingRef = firestore.doc('providerServices/provider-a~service-a')
  const listing = await assertSucceeds(listingRef.get())
  assert.equal(listing.exists, true)

  const publicQuery = firestore
    .collection('providerServices')
    .where('providerId', '==', 'provider-a')
    .where('serviceId', '==', 'service-a')
    .where('isAvailable', '==', true)
  const results = await assertSucceeds(publicQuery.get())
  assert.equal(results.size, 1)
})

test('public list query must constrain provider and service fields used by rules', async () => {
  await seedProviderAndService()
  await seedListing()

  const broadPublicQuery = publicFirestore()
    .collection('providerServices')
    .where('isAvailable', '==', true)

  await assertFails(broadPublicQuery.get())
})

test('public user cannot read an unavailable listing', async () => {
  await seedProviderAndService()
  await seedListing({ isAvailable: false })

  await assertFails(
    publicFirestore().doc('providerServices/provider-a~service-a').get(),
  )
})

test('provider service listings accept only direct Unsplash image URLs', async () => {
  await seedProviderAndService()
  const listingRef = providerFirestore().doc('providerServices/provider-a~service-a')
  const validImageUrl = 'https://images.unsplash.com/photo-1500648767791?auto=format&w=800'
  const plusImageUrl = 'https://plus.unsplash.com/premium_photo-167088123?auto=format&w=800'

  await assertSucceeds(listingRef.set(validListing('provider-a', 'service-a', {
    imageUrl: validImageUrl,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })))
  await assertSucceeds(listingRef.update({
    imageUrl: plusImageUrl,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))

  for (const imageUrl of [
    'http://images.unsplash.com/photo-1500648767791',
    'https://example.com/photo-1500648767791.jpg',
    'https://unsplash.com/photos/example-photo',
    'https://plus.unsplash.com/some-page',
  ]) {
    await assertFails(listingRef.update({
      imageUrl,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }))
  }
})

for (const scenario of [
  {
    name: 'inactive provider profile',
    providerId: 'provider-a',
    serviceId: 'service-a',
    providerActive: false,
    serviceActive: true,
  },
  {
    name: 'inactive global service',
    providerId: 'provider-a',
    serviceId: 'service-a',
    providerActive: true,
    serviceActive: false,
  },
  {
    name: 'missing provider profile',
    providerId: 'provider-missing',
    serviceId: 'service-a',
    seedProvider: false,
    seedService: true,
  },
  {
    name: 'missing global service',
    providerId: 'provider-a',
    serviceId: 'service-missing',
    seedProvider: true,
    seedService: false,
  },
]) {
  test(`public get/list is denied for ${scenario.name}`, async () => {
    if (scenario.seedProvider !== false || scenario.seedService !== false) {
      await testEnvironment.withSecurityRulesDisabled(async (context) => {
        const firestore = context.firestore()
        const writes = []
        if (scenario.seedProvider !== false) {
          writes.push(firestore
            .doc(`providerProfiles/${scenario.providerId}`)
            .set({ isActive: scenario.providerActive ?? true }))
        }
        if (scenario.seedService !== false) {
          writes.push(firestore
            .doc(`services/${scenario.serviceId}`)
            .set({ isActive: scenario.serviceActive ?? true, currency: 'INR' }))
        }
        writes.push(firestore
          .doc(`providerServices/${scenario.providerId}~${scenario.serviceId}`)
          .set(validListing(scenario.providerId, scenario.serviceId)))
        await Promise.all(writes)
      })
    } else {
      await seedListing({
        providerId: scenario.providerId,
        serviceId: scenario.serviceId,
      })
    }

    const firestore = publicFirestore()
    const listingRef = firestore.doc(
      `providerServices/${scenario.providerId}~${scenario.serviceId}`,
    )
    await assertFails(listingRef.get())

    const publicQuery = firestore
      .collection('providerServices')
      .where('isAvailable', '==', true)
    await assertFails(publicQuery.get())
  })
}

test('provider cannot create a listing with a mismatched deterministic ID', async () => {
  await seedProviderAndService()
  const firestore = providerFirestore()

  await assertFails(firestore
    .doc('providerServices/provider-a~different-service')
    .set({
      ...validListing('provider-a', 'service-a'),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }))
})

test('provider cannot update a listing with a mismatched deterministic ID', async () => {
  await seedProviderAndService()
  await seedListing({
    documentId: 'provider-a~different-service',
    providerId: 'provider-a',
    serviceId: 'service-a',
  })

  await assertFails(providerFirestore()
    .doc('providerServices/provider-a~different-service')
    .update({
      customPrice: 3000,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }))
})

test('provider can check a missing deterministic listing before creation', async () => {
  const listing = await assertSucceeds(
    providerFirestore().doc('providerServices/provider-a~service-a').get(),
  )

  assert.equal(listing.exists, false)
})

test('customer can create a pending booking with validated snapshots', async () => {
  await seedBookingReferences()
  const booking = validBooking('customer-a', {
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })

  await assertSucceeds(customerFirestore().collection('bookings').doc().set(booking))
})

test('customer cannot spoof booking ownership or snapshots', async () => {
  await seedBookingReferences()
  const firestore = customerFirestore()
  const spoofedOwner = validBooking('customer-b', {
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const mismatchedPrice = validBooking('customer-a', {
    priceSnapshot: { amountMinor: 9999, currency: 'INR', pricingBasis: 'fixed' },
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const mismatchedService = validBooking('customer-a', {
    serviceSnapshot: {
      serviceName: 'Different Service',
      providerBusinessName: 'Test Business',
      durationMinutes: 60,
      description: 'A test service.',
    },
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const mismatchedProvider = validBooking('customer-a', {
    serviceSnapshot: {
      serviceName: 'Test Service',
      providerBusinessName: 'Different Business',
      durationMinutes: 60,
      description: 'A test service.',
    },
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const mismatchedOfferId = validBooking('customer-a', {
    providerServiceId: 'provider-a~different-service',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })

  await assertFails(firestore.collection('bookings').doc().set(spoofedOwner))
  await assertFails(firestore.collection('bookings').doc().set(mismatchedPrice))
  await assertFails(firestore.collection('bookings').doc().set(mismatchedService))
  await assertFails(firestore.collection('bookings').doc().set(mismatchedProvider))
  await assertFails(firestore.collection('bookings').doc().set(mismatchedOfferId))
})

test('only customers can create pending bookings with approved fields', async () => {
  await seedBookingReferences()
  const providerBooking = validBooking('provider-a', {
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const nonPendingBooking = validBooking('customer-a', {
    status: 'accepted',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const extraFieldBooking = validBooking('customer-a', {
    providerPhone: '+911234567890',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })

  await assertFails(providerFirestore().collection('bookings').doc().set(providerBooking))
  await assertFails(customerFirestore().collection('bookings').doc().set(nonPendingBooking))
  await assertFails(customerFirestore().collection('bookings').doc().set(extraFieldBooking))
})

test('booking creation rejects invalid appointment time and address', async () => {
  await seedBookingReferences()
  const invalidTime = validBooking('customer-a', {
    scheduledAt: firebase.firestore.Timestamp.fromDate(new Date(Date.now() - 60_000)),
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const invalidAddress = validBooking('customer-a', {
    address: {
      line1: '10 Test Street',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      providerPhone: '+911234567890',
    },
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  const invalidTimeZone = validBooking('customer-a', {
    timeZone: 'UTC',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })

  await assertFails(customerFirestore().collection('bookings').doc().set(invalidTime))
  await assertFails(customerFirestore().collection('bookings').doc().set(invalidAddress))
  await assertFails(customerFirestore().collection('bookings').doc().set(invalidTimeZone))
})

for (const scenario of [
  { name: 'inactive provider', providerActive: false },
  { name: 'inactive service', serviceActive: false },
  { name: 'unavailable provider offer', isAvailable: false },
]) {
  test(`booking creation is denied for an ${scenario.name}`, async () => {
    await seedBookingReferences(scenario)
    const booking = validBooking('customer-a', {
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    })

    await assertFails(customerFirestore().collection('bookings').doc().set(booking))
  })
}

test('only booking participants can read and list bookings', async () => {
  await seedBooking({ status: 'pending' })
  const customer = customerFirestore()
  const provider = providerFirestore()
  const allStatuses = [
    'pending',
    'accepted',
    'rejected',
    'in_progress',
    'completed',
    'cancelled',
  ]

  await assertSucceeds(customer.doc('bookings/booking-a').get())
  await assertSucceeds(provider.doc('bookings/booking-a').get())
  await assertFails(customerFirestore('customer-b').doc('bookings/booking-a').get())
  await assertFails(providerFirestore('provider-b').doc('bookings/booking-a').get())
  await assertSucceeds(customer.collection('bookings')
    .where('customerId', '==', 'customer-a')
    .where('status', 'in', allStatuses)
    .orderBy('scheduledAt', 'desc')
    .get())
  await assertSucceeds(provider.collection('bookings')
    .where('providerId', '==', 'provider-a')
    .where('status', 'in', allStatuses)
    .orderBy('scheduledAt', 'desc')
    .get())
  await assertFails(customer.collection('bookings').get())
})

test('customers may cancel pending and accepted bookings only', async () => {
  for (const status of ['pending', 'accepted']) {
    await seedBooking({ bookingId: `cancel-${status}`, status })
    await assertSucceeds(customerFirestore()
      .doc(`bookings/cancel-${status}`)
      .update({
        status: 'cancelled',
        cancelledBy: 'customer-a',
        cancelledAt: firebase.firestore.FieldValue.serverTimestamp(),
        cancellationReason: 'Schedule changed.',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      }))
  }
})

for (const status of ['in_progress', 'completed', 'rejected', 'cancelled']) {
  test(`customer cannot cancel a ${status} booking`, async () => {
    await seedBooking({ status })
    await assertFails(customerFirestore().doc('bookings/booking-a').update({
      status: 'cancelled',
      cancelledBy: 'customer-a',
      cancelledAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }))
  })
}

test('assigned provider can reject a pending booking', async () => {
  await seedBooking({ status: 'pending' })
  await assertSucceeds(providerFirestore().doc('bookings/booking-a').update({
    status: 'rejected',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
})

test('provider acceptance and contact creation must be atomic', async () => {
  await seedBookingReferences()
  await seedBooking({ status: 'pending' })

  const firestore = providerFirestore()
  const bookingRef = firestore.doc('bookings/booking-a')
  const providerPrivateRef = firestore.doc('providerPrivate/provider-a')
  const contactRef = firestore.doc('bookings/booking-a/privateContact/contact')

  await assertSucceeds(firestore.runTransaction(async (transaction) => {
    const [bookingSnapshot, providerPrivateSnapshot] = await Promise.all([
      transaction.get(bookingRef),
      transaction.get(providerPrivateRef),
    ])
    assert.equal(bookingSnapshot.data().status, 'pending')
    assert.equal(providerPrivateSnapshot.data().phone, '+911234567890')
    transaction.update(bookingRef, {
      status: 'accepted',
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    })
    transaction.set(contactRef, {
      providerId: 'provider-a',
      providerPhone: providerPrivateSnapshot.data().phone,
      sharedAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    })
  }))
})

test('acceptance without matching private contact is denied', async () => {
  await seedBookingReferences()
  await seedBooking({ status: 'pending' })

  await assertFails(providerFirestore().doc('bookings/booking-a').update({
    status: 'accepted',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))

  const firestore = providerFirestore()
  const batch = firestore.batch()
  batch.update(firestore.doc('bookings/booking-a'), {
    status: 'accepted',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  batch.set(firestore.doc('bookings/booking-a/privateContact/contact'), {
    providerId: 'provider-a',
    providerPhone: '+910000000000',
    sharedAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  })
  await assertFails(batch.commit())
})

test('provider can start and complete an accepted booking', async () => {
  await seedBooking({ status: 'accepted' })
  await seedPrivateContact()
  const bookingRef = providerFirestore().doc('bookings/booking-a')

  await assertSucceeds(bookingRef.update({
    status: 'in_progress',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
  await assertSucceeds(bookingRef.update({
    status: 'completed',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
})

test('createBooking rejects a changed provider price and saves the reviewed price', async () => {
  const customerId = await createServiceCustomer()
  const providerId = 'provider-a'
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await Promise.all([
      firestore.doc(`providerProfiles/${providerId}`).set({
        providerId,
        businessName: 'Test Business',
        isActive: true,
      }),
      firestore.doc('services/service-a').set({
        name: 'Test Service',
        description: 'A test service.',
        duration: 60,
        currency: 'INR',
        isActive: true,
      }),
      firestore.doc(`providerServices/${providerId}~service-a`).set({
        ...validListing(providerId, 'service-a'),
        customPrice: 29900,
      }),
    ])
  })

  const dateParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(Date.now() + 48 * 60 * 60 * 1000))
  const date = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]))
  const request = {
    providerId,
    serviceId: 'service-a',
    scheduledDate: `${date.year}-${date.month}-${date.day}`,
    scheduledTime: '10:00',
    address: {
      line1: '10 Test Street',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
    },
  }

  await assert.rejects(
    bookingService.createBooking({ ...request, expectedPriceMinor: 29800 }),
    (error) => error.code === 'booking/price-changed',
  )

  const result = await bookingService.createBooking({
    ...request,
    expectedPriceMinor: 29900,
  })
  let created
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const snapshot = await context.firestore()
      .doc(`bookings/${result.bookingId}`)
      .get()
    created = snapshot.data()
  })

  assert.equal(created.customerId, customerId)
  assert.equal(created.status, 'pending')
  assert.equal(created.priceSnapshot.amountMinor, 29900)
  assert.equal(created.priceSnapshot.currency, 'INR')
})

test('booking service acceptBooking atomically accepts and creates private contact', async () => {
  const providerId = await createServiceProvider()
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc(`providerPrivate/${providerId}`).set({
      providerId,
      phone: '+911234567890',
    })
  })
  await seedBooking({
    bookingId: 'service-accept-booking',
    overrides: {
      providerId,
      providerServiceId: `${providerId}~service-a`,
    },
  })

  await assertSucceeds(bookingService.acceptBooking('service-accept-booking'))

  let result
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    const [bookingSnapshot, contactSnapshot] = await Promise.all([
      firestore.doc('bookings/service-accept-booking').get(),
      firestore.doc(
        'bookings/service-accept-booking/privateContact/contact',
      ).get(),
    ])
    result = {
      booking: bookingSnapshot.data(),
      contact: contactSnapshot.data(),
    }
  })

  assert.equal(result.booking.status, 'accepted')
  assert.equal(result.contact.providerId, providerId)
  assert.equal(result.contact.providerPhone, '+911234567890')
  assert.ok(result.contact.sharedAt instanceof firebase.firestore.Timestamp)
})

test('provider cannot skip booking lifecycle states or alter snapshots', async () => {
  await seedBooking({ status: 'pending' })
  const bookingRef = providerFirestore().doc('bookings/booking-a')

  await assertFails(bookingRef.update({
    status: 'in_progress',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
  await assertFails(bookingRef.update({
    status: 'accepted',
    priceSnapshot: { amountMinor: 1, currency: 'INR', pricingBasis: 'fixed' },
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
  await assertFails(bookingRef.update({
    status: 'cancelled',
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
})

test('customers cannot create or modify private contact records', async () => {
  await seedBooking({ status: 'pending' })
  const customer = customerFirestore()
  const contactRef = customer.doc('bookings/booking-a/privateContact/contact')

  await assertFails(contactRef.set({
    providerId: 'provider-a',
    providerPhone: '+911234567890',
    sharedAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }))
  await seedPrivateContact()
  await assertFails(contactRef.update({
    providerPhone: '+910000000000',
  }))
})

test('only assigned participants read contact for accepted and in-progress bookings', async () => {
  for (const status of ['accepted', 'in_progress']) {
    await seedBooking({ status })
    await seedPrivateContact()
    const contactPath = 'bookings/booking-a/privateContact/contact'

    await assertSucceeds(customerFirestore().doc(contactPath).get())
    await assertSucceeds(providerFirestore().doc(contactPath).get())
    await assertFails(customerFirestore('customer-b').doc(contactPath).get())
    await assertFails(providerFirestore('provider-b').doc(contactPath).get())
    await assertFails(publicFirestore().doc(contactPath).get())
  }
})

test('contact access expires 30 days after completion', async () => {
  const currentTime = Date.now()
  const recentCompletion = firebase.firestore.Timestamp.fromDate(
    new Date(currentTime - 29 * 24 * 60 * 60 * 1000),
  )
  const expiredCompletion = firebase.firestore.Timestamp.fromDate(
    new Date(currentTime - 31 * 24 * 60 * 60 * 1000),
  )

  await seedBooking({
    status: 'completed',
    updatedAt: recentCompletion,
  })
  await seedPrivateContact()
  await assertSucceeds(customerFirestore()
    .doc('bookings/booking-a/privateContact/contact')
    .get())

  await seedBooking({
    bookingId: 'expired-booking',
    status: 'completed',
    updatedAt: expiredCompletion,
  })
  await seedPrivateContact({ bookingId: 'expired-booking' })
  await assertFails(customerFirestore()
    .doc('bookings/expired-booking/privateContact/contact')
    .get())
})

for (const status of ['pending', 'rejected', 'cancelled']) {
  test(`private contact is not readable for a ${status} booking`, async () => {
    await seedBooking({ status })
    await seedPrivateContact()
    await assertFails(customerFirestore()
      .doc('bookings/booking-a/privateContact/contact')
      .get())
  })
}

test('provider service saves and updates profiles and listings through the service APIs', async () => {
  const providerId = await createServiceProvider()
  const initialImageUrl = 'https://images.unsplash.com/photo-1500648767791?auto=format&w=800'
  const replacementImageUrl = 'https://plus.unsplash.com/premium_photo-167088123?auto=format&w=800'
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc('services/service-a').set({
      name: 'Test Service',
      description: 'A test service.',
      duration: 60,
      currency: 'INR',
      isActive: true,
    })
  })

  await assertSucceeds(providerService.saveProviderBusinessProfile({
    providerId,
    businessName: 'Emulator Test Studio',
    description: 'Provider service integration test.',
    city: 'Pune',
    state: 'Maharashtra',
    phone: '+911234567890',
    address: {
      line1: '10 Test Street',
      line2: '',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      country: 'India',
    },
  }))
  await assertSucceeds(providerService.createProviderServiceListing({
    providerId,
    serviceId: 'service-a',
    customPrice: 29900,
    description: 'Initial offer.',
    imageUrl: initialImageUrl,
  }))
  await assertSucceeds(providerService.updateProviderServiceListing({
    providerId,
    serviceId: 'service-a',
    customPrice: 32000,
    description: 'Updated offer.',
    imageUrl: replacementImageUrl,
  }))
  await assertSucceeds(providerService.setProviderServiceAvailability({
    providerId,
    serviceId: 'service-a',
    isAvailable: false,
  }))

  const [profile, privateProfile, listings] = await Promise.all([
    providerService.fetchProviderProfile(providerId),
    providerService.fetchProviderPrivateProfile(providerId),
    providerService.fetchProviderServiceListings(providerId),
  ])
  assert.equal(profile.businessName, 'Emulator Test Studio')
  assert.equal(privateProfile.verificationStatus, 'pending')
  assert.equal(listings.length, 1)
  assert.equal(listings[0].id, `${providerId}~service-a`)
  assert.equal(listings[0].customPrice, 32000)
  assert.equal(listings[0].imageUrl, replacementImageUrl)
  assert.equal(listings[0].isAvailable, false)

  await assertSucceeds(providerService.updateProviderServiceListing({
    providerId,
    serviceId: 'service-a',
    customPrice: 32000,
    description: 'Updated offer.',
    imageUrl: '',
  }))
  const listingsAfterClear = await providerService.fetchProviderServiceListings(providerId)
  assert.equal(listingsAfterClear[0].imageUrl, undefined)
})

test('customer offer mapping keeps each provider image with its own listing', async () => {
  const serviceId = 'service-image-mapping'
  const providerIds = await Promise.all([
    createServiceProvider(),
    createServiceProvider(),
    createServiceProvider(),
    createServiceProvider(),
  ])
  const imageUrls = [
    'https://images.unsplash.com/photo-1500648767791?auto=format&w=800',
    'https://plus.unsplash.com/premium_photo-167088123?auto=format&w=800',
    undefined,
    'https://example.com/not-an-unsplash-image.jpg',
  ]

  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await firestore.doc(`services/${serviceId}`).set({
      isActive: true,
      currency: 'INR',
    })
    await Promise.all(providerIds.map((providerId, index) => {
      const listing = validListing(providerId, serviceId)
      if (imageUrls[index] !== undefined) listing.imageUrl = imageUrls[index]

      return Promise.all([
        firestore.doc(`providerProfiles/${providerId}`).set({
          providerId,
          businessName: `Test Provider ${index}`,
          city: 'Pune',
          state: 'Maharashtra',
          isActive: true,
        }),
        firestore.doc(`providerServices/${providerId}~${serviceId}`).set(listing),
      ])
    }))
  })

  const offers = await catalogService.fetchAvailableProviderOffers({
    id: serviceId,
    currency: 'INR',
  })
  const offersByProvider = new Map(offers.map((offer) => [offer.providerId, offer]))

  assert.equal(offers.length, providerIds.length)
  for (const index of [0, 1]) {
    assert.equal(offersByProvider.get(providerIds[index]).imageUrl, imageUrls[index])
  }
  assert.equal(offersByProvider.get(providerIds[2]).imageUrl, undefined)
  assert.equal(offersByProvider.get(providerIds[3]).imageUrl, undefined)
})
