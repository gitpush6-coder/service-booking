export const USER_ROLES = Object.freeze({
  CUSTOMER: 'customer',
  PROVIDER: 'provider',
  ADMIN: 'admin',
})

export const REGISTRATION_ROLES = Object.freeze([
  USER_ROLES.CUSTOMER,
  USER_ROLES.PROVIDER,
])

export function isUserRole(role) {
  return Object.values(USER_ROLES).includes(role)
}

export function isRegistrationRole(role) {
  return REGISTRATION_ROLES.includes(role)
}

export function getDashboardPath(role) {
  const paths = {
    [USER_ROLES.CUSTOMER]: '/customer/dashboard',
    [USER_ROLES.PROVIDER]: '/provider/dashboard',
    [USER_ROLES.ADMIN]: '/admin/dashboard',
  }

  return paths[role] ?? null
}
