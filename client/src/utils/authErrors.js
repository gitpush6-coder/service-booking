const errorMessages = {
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/weak-password': 'Choose a stronger password with at least 8 characters.',
  'auth/user-disabled': 'This account has been disabled. Contact the project administrator.',
  'auth/invalid-credential': 'The email or password is incorrect.',
  'auth/invalid-login-credentials': 'The email or password is incorrect.',
  'auth/user-not-found': 'The email or password is incorrect.',
  'auth/wrong-password': 'The email or password is incorrect.',
  'auth/too-many-requests': 'Too many attempts. Wait a little while before trying again.',
  'auth/network-request-failed': 'A network error interrupted the request. Check your connection and try again.',
  'auth/operation-not-allowed': 'Email and password sign-in is not enabled for this project.',
  'auth/not-configured': 'Authentication is unavailable because Firebase is not configured.',
  'auth/invalid-role': 'Choose Customer or Service Provider.',
  'auth/profile-setup-failed': 'Your account was created, but its profile could not be saved. Contact the project administrator before signing in.',
  'firestore/permission-denied': 'Your profile could not be accessed. Check the Firestore security rules or contact the project administrator.',
  'permission-denied': 'Your profile could not be accessed. Check the Firestore security rules or contact the project administrator.',
  'profile/missing': 'Your account is signed in, but its profile is missing. Dashboard access is disabled; contact the project administrator.',
  'profile/invalid': 'Your account profile is incomplete or has an unsupported role. Dashboard access is disabled; contact the project administrator.',
  'profile/name-invalid': 'Enter a full name between 2 and 100 characters.',
}

export function getFirebaseErrorCode(error) {
  return error && typeof error === 'object' && typeof error.code === 'string'
    ? error.code
    : 'unknown'
}

export function createAuthError(code) {
  const error = new Error(code)
  error.code = code
  return error
}

export function getAuthErrorMessage(error, fallback = 'We could not complete your request. Please try again.') {
  return errorMessages[getFirebaseErrorCode(error)] ?? fallback
}
