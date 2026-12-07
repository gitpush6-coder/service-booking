import { getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const environment = import.meta.env
  ?? (typeof process === 'undefined' ? {} : process.env)
const emulatorModeFlag = environment.VITE_FIREBASE_EMULATOR_MODE

if (
  emulatorModeFlag !== undefined
  && emulatorModeFlag !== ''
  && !['true', 'false'].includes(emulatorModeFlag)
) {
  throw new Error(
    'VITE_FIREBASE_EMULATOR_MODE must be exactly "true" or "false".',
  )
}

const emulatorMode = emulatorModeFlag === 'true'
const isProductionBuild = import.meta.env?.PROD === true

if (emulatorMode && isProductionBuild) {
  throw new Error(
    'Firebase Emulator mode cannot be enabled in a production build.',
  )
}

if (emulatorMode && import.meta.env?.DEV !== true) {
  throw new Error(
    'Firebase Emulator mode requires the Vite development server; no Firebase connection was initialized.',
  )
}

const emulatorProjectId = 'demo-service-booking'
const firebaseConfig = emulatorMode
  ? {
      apiKey: 'demo-api-key',
      authDomain: 'localhost',
      projectId: emulatorProjectId,
      appId: '1:123456789:web:demo-service-booking',
    }
  : {
      apiKey: environment.VITE_FIREBASE_API_KEY,
      authDomain: environment.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: environment.VITE_FIREBASE_PROJECT_ID,
      storageBucket: environment.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: environment.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: environment.VITE_FIREBASE_APP_ID,
    }

const missingVariables = Object.entries(firebaseConfig)
  .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
  .map(([key]) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`)

export const firebaseConfigError = missingVariables.length
  ? `Firebase is not configured. Missing environment variable(s): ${missingVariables.join(', ')}. Copy client/.env.example to client/.env.local and add the values from your Firebase web app.`
  : null

const existingDefaultApp = getApps().find((app) => app.name === '[DEFAULT]')

if (
  emulatorMode
  && existingDefaultApp
  && existingDefaultApp.options.projectId !== emulatorProjectId
) {
  throw new Error(
    'Firebase Emulator mode found an existing app for a different project. Restart the development server.',
  )
}

export const firebaseApp = firebaseConfigError
  ? null
  : existingDefaultApp ?? initializeApp(firebaseConfig)

export const auth = firebaseApp ? getAuth(firebaseApp) : null
export const db = firebaseApp ? getFirestore(firebaseApp) : null

if (import.meta.env?.DEV === true && emulatorMode && firebaseApp && auth && db) {
  const connectionStateKey = Symbol.for(
    'service-booking.firebase-emulator-connection-state',
  )
  const connectionStates = globalThis[connectionStateKey]
    ?? (globalThis[connectionStateKey] = new WeakMap())
  const existingState = connectionStates.get(firebaseApp)

  if (existingState?.status === 'failed') {
    throw existingState.error
  }
  if (!existingState) {
    const state = { status: 'connecting', error: null }
    connectionStates.set(firebaseApp, state)
    try {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
        disableWarnings: true,
      })
      connectFirestoreEmulator(db, '127.0.0.1', 8080)
      state.status = 'connected'
      console.info(
        `[Firebase] Emulator mode enabled for ${emulatorProjectId}; Auth and Firestore requests are restricted to local endpoints.`,
      )
    } catch (error) {
      state.status = 'failed'
      state.error = new Error(
        'Could not initialize both Firebase emulators. Emulator mode will not fall back to production.',
        { cause: error },
      )
      throw state.error
    }
  }
}

if (environment.DEV) {
  if (firebaseConfigError) {
    console.warn(`[Firebase] ${firebaseConfigError}`)
  } else if (!emulatorMode) {
    console.info(
      '[Firebase] App, Authentication, and Firestore SDK instances initialized. Live service connectivity has not been tested.',
    )
  }
}
