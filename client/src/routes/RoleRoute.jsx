import { Navigate, Outlet, useLocation } from 'react-router-dom'
import AccessDenied from '../pages/public/AccessDenied.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { isAdminRouteAuthorized } from '../utils/adminAuthorization.js'

function RoleRoute({ allowedRoles = [], requireAdminClaim = false }) {
  const { role, isAdmin, claimsStatus, refreshAdminClaims } = useAuth()
  const location = useLocation()

  if (requireAdminClaim && claimsStatus === 'error') {
    return (
      <AccessDenied
        message="We could not verify your administrator access. Refresh your token and try again."
        onRetry={refreshAdminClaims}
        requestedPath={location.pathname}
        retryLabel="Retry verification"
      />
    )
  }

  const isAllowed = requireAdminClaim
    ? isAdminRouteAuthorized(isAdmin, claimsStatus)
    : allowedRoles.includes(role)

  if (!isAllowed) {
    return <AccessDenied requestedPath={location.pathname} />
  }

  return <Outlet />
}

export default RoleRoute
