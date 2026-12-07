const directUnsplashImageUrl = /^https:\/\/(?:images\.unsplash\.com\/photo-[^/]+|plus\.unsplash\.com\/(?:premium_)?photo-[^/]+)$/

export function isValidUnsplashImageUrl(value) {
  if (
    typeof value !== 'string'
    || !value
    || value !== value.trim()
    || /\s/.test(value)
    || !value.startsWith('https://')
  ) {
    return false
  }

  let url
  try {
    url = new URL(value)
  } catch {
    return false
  }

  return url.protocol === 'https:'
    && !url.username
    && !url.password
    && !url.port
    && directUnsplashImageUrl.test(value)
}
