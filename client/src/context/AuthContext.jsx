import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { onIdTokenChanged } from 'firebase/auth'
import { auth } from '../firebase/auth.js'
import { firebaseConfigError } from '../firebase/config.js'
import { verifyAdminClaim } from '../utils/adminAuthorization.js'
import {
  getUserProfile,
  isValidUserProfile,
  logoutUser,
} from '../services/authService.js'
import { getAuthErrorMessage, getFirebaseErrorCode } from '../utils/authErrors.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [profileStatus, setProfileStatus] = useState(auth ? 'loading' : 'unconfigured')
  const [profileError, setProfileError] = useState(firebaseConfigError)
  const [isAdmin, setIsAdmin] = useState(false)
  const [claimsStatus, setClaimsStatus] = useState(auth ? 'loading' : 'unconfigured')
  const profileRequestId = useRef(0)
  const claimsRequestId = useRef(0)
  const profileUserId = useRef(null)

  const loadProfile = useCallback(async (user, requestId) => {
    try {
      const profile = await getUserProfile(user.uid)

      if (requestId !== profileRequestId.current) {
        return null
      }

      if (!profile) {
        setUserProfile(null)
        setProfileStatus('missing')
        setProfileError(getAuthErrorMessage({ code: 'profile/missing' }))
        return null
      }

      if (!isValidUserProfile(profile, user)) {
        setUserProfile(null)
        setProfileStatus('invalid')
        setProfileError(getAuthErrorMessage({ code: 'profile/invalid' }))
        return null
      }

      setUserProfile(profile)
      setProfileStatus('ready')
      setProfileError('')
      return profile
    } catch (error) {
      if (requestId !== profileRequestId.current) {
        return null
      }

      setUserProfile(null)
      setProfileStatus('error')
      setProfileError(
        getAuthErrorMessage(
          error,
          'We could not load your account profile. Check your connection and try again.',
        ),
      )

      if (import.meta.env.DEV) {
        console.warn('[Auth] Could not load the signed-in user profile.', getFirebaseErrorCode(error))
      }

      return null
    }
  }, [])

  const loadAdminClaim = useCallback(async (user, requestId, forceRefresh = false) => {
    const verification = await verifyAdminClaim(user, forceRefresh)

    if (requestId === claimsRequestId.current) {
      setIsAdmin(verification.isAdmin)
      setClaimsStatus(verification.status)

      if (verification.error && import.meta.env.DEV) {
        console.warn(
          '[Auth] Could not verify the administrator claim.',
          getFirebaseErrorCode(verification.error),
        )
      }
    }

    return verification.isAdmin
  }, [])

  useEffect(() => {
    if (!auth) {
      setProfileStatus('unconfigured')
      setClaimsStatus('unconfigured')
      setProfileError(firebaseConfigError)
      return undefined
    }

    const unsubscribe = onIdTokenChanged(
      auth,
      (user) => {
        const claimsRequestIdValue = ++claimsRequestId.current
        setClaimsStatus(user ? 'loading' : 'unauthenticated')
        setIsAdmin(false)
        setCurrentUser(user)

        if (!user) {
          profileRequestId.current += 1
          profileUserId.current = null
          setUserProfile(null)
          setProfileStatus('unauthenticated')
          setProfileError('')
          return
        }

        void loadAdminClaim(user, claimsRequestIdValue)

        if (profileUserId.current === user.uid) return

        const requestId = ++profileRequestId.current
        profileUserId.current = user.uid
        setUserProfile(null)
        setProfileError('')
        setProfileStatus('loading')
        void loadProfile(user, requestId)
      },
      (error) => {
        profileRequestId.current += 1
        claimsRequestId.current += 1
        profileUserId.current = null
        setCurrentUser(null)
        setUserProfile(null)
        setIsAdmin(false)
        setProfileStatus('error')
        setClaimsStatus('error')
        setProfileError(getAuthErrorMessage(error, 'Authentication could not be initialized.'))

        if (import.meta.env.DEV) {
          console.warn('[Auth] Firebase auth state listener failed.', getFirebaseErrorCode(error))
        }
      },
    )

    return () => {
      profileRequestId.current += 1
      claimsRequestId.current += 1
      unsubscribe()
    }
  }, [loadAdminClaim, loadProfile])

  const refreshUserProfile = useCallback(async () => {
    const user = auth?.currentUser ?? currentUser

    if (!user) {
      return null
    }

    const requestId = ++profileRequestId.current
    profileUserId.current = user.uid
    setCurrentUser(user)
    setUserProfile(null)
    setProfileStatus('loading')
    setProfileError('')
    return loadProfile(user, requestId)
  }, [currentUser, loadProfile])

  const refreshAdminClaims = useCallback(async () => {
    const user = auth?.currentUser ?? currentUser
    if (!user) {
      setIsAdmin(false)
      setClaimsStatus('unauthenticated')
      return false
    }

    const requestId = ++claimsRequestId.current
    setClaimsStatus('loading')
    return loadAdminClaim(user, requestId, true)
  }, [currentUser, loadAdminClaim])

  const loading = Boolean(auth)
    && (profileStatus === 'loading' || claimsStatus === 'loading')
  const logout = useCallback(() => logoutUser(), [])

  const value = useMemo(
    () => ({
      currentUser,
      userProfile,
      role: userProfile?.role ?? null,
      isAdmin,
      claimsStatus,
      loading,
      isAuthenticated: Boolean(currentUser),
      profileStatus,
      profileError,
      refreshUserProfile,
      refreshAdminClaims,
      logout,
    }),
    [
      currentUser,
      userProfile,
      isAdmin,
      claimsStatus,
      loading,
      profileStatus,
      profileError,
      refreshUserProfile,
      refreshAdminClaims,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }

  return context
}
