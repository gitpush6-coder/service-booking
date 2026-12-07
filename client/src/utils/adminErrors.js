export function getAdminErrorMessage(error, action = 'complete this request') {
  if (error?.code === 'admin/duplicate-service-slug') {
    return 'A service with this slug already exists. Choose a different slug.'
  }

  if (error?.code === 'admin/invalid-customer-profile') {
    return 'A customer profile has an invalid UID or role and could not be displayed.'
  }

  if (error?.code === 'permission-denied') {
    return 'Access was denied. Confirm your administrator access and Firestore rules.'
  }

  if (error?.code === 'failed-precondition') {
    return 'Firestore could not run this query. Confirm the required index is enabled.'
  }

  if (error?.code === 'unavailable' || error?.code === 'network-request-failed') {
    return 'The service is temporarily unavailable. Check your connection and try again.'
  }

  return `We could not ${action}. Please try again.`
}
