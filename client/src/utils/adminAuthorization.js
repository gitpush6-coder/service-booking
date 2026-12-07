import { getIdTokenResult } from 'firebase/auth'

export function hasAdminClaim(tokenResult) {
  return tokenResult?.claims?.admin === true
}

export async function verifyAdminClaim(
  user,
  forceRefresh = false,
  tokenResultReader = getIdTokenResult,
) {
  try {
    const tokenResult = await tokenResultReader(user, forceRefresh)
    return {
      isAdmin: hasAdminClaim(tokenResult),
      status: 'ready',
      error: null,
    }
  } catch (error) {
    return {
      isAdmin: false,
      status: 'error',
      error,
    }
  }
}

export function isAdminRouteAuthorized(isAdmin, claimsStatus) {
  return claimsStatus === 'ready' && isAdmin === true
}
