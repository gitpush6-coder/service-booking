import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { isRegistrationRole, isUserRole } from '../constants/roles.js'
import { auth } from '../firebase/auth.js'
import { db } from '../firebase/firestore.js'
import { createAuthError, getFirebaseErrorCode } from '../utils/authErrors.js'

function requireAuth() {
  if (!auth) {
    throw createAuthError('auth/not-configured')
  }

  return auth
}

function requireFirestore() {
  if (!db) {
    throw createAuthError('auth/not-configured')
  }

  return db
}

export async function createUserProfile({ uid, fullName, email, role }) {
  const currentAuth = requireAuth()
  const firestore = requireFirestore()

  if (!uid || currentAuth.currentUser?.uid !== uid) {
    throw createAuthError('profile/invalid')
  }

  if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
    throw createAuthError('profile/name-invalid')
  }

  if (!isRegistrationRole(role)) {
    throw createAuthError('auth/invalid-role')
  }

  if (typeof email !== 'string' || !email.trim()) {
    throw createAuthError('auth/invalid-email')
  }

  await setDoc(doc(firestore, 'users', uid), {
    uid,
    fullName: fullName.trim(),
    email,
    role,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return { uid, fullName: fullName.trim(), email, role }
}

export async function getUserProfile(uid) {
  const currentAuth = requireAuth()
  const firestore = requireFirestore()

  if (!uid || currentAuth.currentUser?.uid !== uid) {
    throw createAuthError('profile/invalid')
  }

  const profileSnapshot = await getDoc(doc(firestore, 'users', uid))
  return profileSnapshot.exists() ? profileSnapshot.data() : null
}

export function isValidUserProfile(profile, user) {
  const isTimestamp = (value) => value && typeof value.toDate === 'function'

  return Boolean(
    profile &&
      user &&
      profile.uid === user.uid &&
      typeof profile.fullName === 'string' &&
      profile.fullName.trim().length >= 2 &&
      typeof profile.email === 'string' &&
      profile.email === user.email &&
      isUserRole(profile.role) &&
      isTimestamp(profile.createdAt) &&
      isTimestamp(profile.updatedAt),
  )
}

export async function registerUser({ fullName, email, password, role }) {
  const currentAuth = requireAuth()
  const normalizedName = typeof fullName === 'string' ? fullName.trim() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    throw createAuthError('profile/name-invalid')
  }

  if (!normalizedEmail) {
    throw createAuthError('auth/invalid-email')
  }

  if (!password || password.length < 8 || password.length > 128) {
    throw createAuthError('auth/weak-password')
  }

  if (!isRegistrationRole(role)) {
    throw createAuthError('auth/invalid-role')
  }

  const credential = await createUserWithEmailAndPassword(
    currentAuth,
    normalizedEmail,
    password,
  )

  try {
    await updateProfile(credential.user, { displayName: normalizedName })
    const profile = await createUserProfile({
      uid: credential.user.uid,
      fullName: normalizedName,
      email: credential.user.email ?? normalizedEmail,
      role,
    })

    return { user: credential.user, profile }
  } catch (error) {
    if (import.meta.env?.DEV) {
      console.error(
        '[Auth] Profile setup failed after account creation.',
        getFirebaseErrorCode(error),
      )
    }

    try {
      await deleteUser(credential.user)
    } catch (deleteError) {
      if (import.meta.env?.DEV) {
        console.error(
          '[Auth] Could not remove the account created after profile setup failed.',
          getFirebaseErrorCode(deleteError),
        )
      }
    }

    if (currentAuth.currentUser?.uid === credential.user.uid) {
      try {
        await signOut(currentAuth)
      } catch (signOutError) {
        if (import.meta.env?.DEV) {
          console.error(
            '[Auth] Could not clear the session after profile setup failed.',
            getFirebaseErrorCode(signOutError),
          )
        }
      }
    }

    throw createAuthError('auth/profile-setup-failed')
  }
}

export async function loginUser(email, password) {
  const currentAuth = requireAuth()
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!normalizedEmail) {
    throw createAuthError('auth/invalid-email')
  }

  if (!password) {
    throw createAuthError('auth/invalid-credential')
  }

  return signInWithEmailAndPassword(currentAuth, normalizedEmail, password)
}

export async function logoutUser() {
  await signOut(requireAuth())
}

export async function resetUserPassword(email) {
  const currentAuth = requireAuth()
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!normalizedEmail) {
    throw createAuthError('auth/invalid-email')
  }

  await sendPasswordResetEmail(currentAuth, normalizedEmail)
}
