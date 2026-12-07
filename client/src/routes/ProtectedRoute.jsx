import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Alert from '../components/common/Alert.jsx'
import Button from '../components/common/Button.jsx'
import LogoutButton from '../components/auth/LogoutButton.jsx'
import PageContainer from '../components/layout/PageContainer.jsx'
import PublicWebsiteLayout from '../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../components/layout/SectionContainer.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getAuthErrorMessage } from '../utils/authErrors.js'

function ProtectedRoute() {
  const location = useLocation()
  const {
    currentUser,
    loading,
    claimsStatus,
    userProfile,
    profileStatus,
    profileError,
    refreshUserProfile,
  } = useAuth()

  if (loading) {
    return (
      <PublicWebsiteLayout>
        <SectionContainer>
          <PageContainer>
            <p aria-live="polite" className="type-body" role="status">
              {location.pathname === '/admin/dashboard' && claimsStatus === 'loading'
                ? 'Verifying administrator access…'
                : 'Checking your account…'}
            </p>
          </PageContainer>
        </SectionContainer>
      </PublicWebsiteLayout>
    )
  }

  if (!currentUser) {
    return <Navigate replace state={{ from: location }} to="/login" />
  }

  if (profileStatus !== 'ready' || !userProfile) {
    const [message, retryLabel] =
      profileStatus === 'missing'
        ? [getAuthErrorMessage({ code: 'profile/missing' }), '']
        : profileStatus === 'invalid'
          ? [getAuthErrorMessage({ code: 'profile/invalid' }), '']
          : [profileError || 'Your account profile could not be verified.', 'Try again']

    return (
      <PublicWebsiteLayout>
        <SectionContainer className="bg-soft-background">
          <PageContainer className="max-w-2xl">
            <div className="ui-card">
              <h1 className="type-section-title">Account profile unavailable</h1>
              <Alert className="mt-4" role="alert" variant="error">
                {message}
              </Alert>
              <div className="mt-5 flex flex-wrap gap-3">
                {retryLabel && (
                  <Button onClick={refreshUserProfile} variant="outline">
                    {retryLabel}
                  </Button>
                )}
                <LogoutButton />
              </div>
            </div>
          </PageContainer>
        </SectionContainer>
      </PublicWebsiteLayout>
    )
  }

  return <Outlet />
}

export default ProtectedRoute
