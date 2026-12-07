export function getCatalogErrorMessage(error) {
  const code = typeof error?.code === 'string'
    ? error.code.split('/').pop()
    : ''

  if (code === 'permission-denied' || code === 'unauthenticated') {
    return 'The catalog is temporarily unavailable. Please try again later.'
  }

  if (
    code === 'unavailable'
    || code === 'deadline-exceeded'
    || code === 'network-request-failed'
  ) {
    return 'We could not connect to the catalog. Check your internet connection and try again.'
  }

  if (code === 'failed-precondition') {
    return 'The catalog is temporarily unavailable. Please try again later.'
  }

  return 'We could not load the catalog. Please try again.'
}
