import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Alert from '../../components/common/Alert.jsx'
import Button from '../../components/common/Button.jsx'
import PasswordInput from '../../components/common/PasswordInput.jsx'
import TextInput from '../../components/common/TextInput.jsx'
import AuthPageLayout from '../../components/auth/AuthPageLayout.jsx'
import LogoutButton from '../../components/auth/LogoutButton.jsx'
import { getDashboardPath, USER_ROLES } from '../../constants/roles.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { loginUser } from '../../services/authService.js'
import { getAuthErrorMessage } from '../../utils/authErrors.js'
import { isValidEmail } from '../../utils/validation.js'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    currentUser,
    loading,
    profileStatus,
    profileError,
    userProfile,
  } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [pendingUserId, setPendingUserId] = useState('')

  useEffect(() => {
    if (loading || !currentUser || profileStatus === 'loading') {
      return
    }

    if (profileStatus === 'ready' && userProfile) {
      const dashboardPath = getDashboardPath(userProfile.role)
      if (dashboardPath) {
        const requestedPath = location.state?.from?.pathname
        const isCustomerBookingRequest = userProfile.role === USER_ROLES.CUSTOMER
          && /^\/customer\/bookings\/new\/[^/]+\/[^/]+$/.test(requestedPath ?? '')
        navigate(
          requestedPath === dashboardPath || isCustomerBookingRequest
            ? requestedPath
            : dashboardPath,
          {
          replace: true,
          },
        )
      }
      return
    }

    if (
      pendingUserId &&
      currentUser.uid === pendingUserId &&
      ['missing', 'invalid', 'error'].includes(profileStatus)
    ) {
      setSubmitError(profileError || 'Your account profile could not be verified.')
      setPendingUserId('')
    }
  }, [
    currentUser,
    loading,
    location.state,
    navigate,
    pendingUserId,
    profileError,
    profileStatus,
    userProfile,
  ])

  async function handleSubmit(event) {
    event.preventDefault()
    const normalizedEmail = email.trim()
    const nextEmailError = isValidEmail(normalizedEmail) ? '' : 'Enter a valid email address.'
    const nextPasswordError = password ? '' : 'Enter your password.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setSubmitError('')

    if (nextEmailError || nextPasswordError) {
      return
    }

    setSubmitting(true)

    try {
      const credential = await loginUser(normalizedEmail, password)
      setPendingUserId(credential.user.uid)
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error, 'We could not sign you in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const configurationUnavailable = profileStatus === 'unconfigured'
  const profileIssue = currentUser && ['missing', 'invalid', 'error'].includes(profileStatus)

  return (
    <AuthPageLayout
      description="Sign in to continue to your account."
      footer={
        <p className="type-body text-center">
          New to the marketplace?{' '}
          <Link className="font-semibold text-primary hover:text-primary-hover" to="/register">
            Create an account
          </Link>
        </p>
      }
      title="Log in"
    >
      {configurationUnavailable && (
        <Alert className="mb-5" role="alert" variant="error">
          Authentication is unavailable because Firebase is not configured.
        </Alert>
      )}
      {submitError && (
        <Alert className="mb-5" role="alert" variant="error">
          {submitError}
          {currentUser && <LogoutButton className="mt-2" />}
        </Alert>
      )}
      {profileIssue && !submitError && (
        <Alert className="mb-5" role="alert" variant="error">
          {profileError || 'Your signed-in account does not have a verified profile.'}
          <LogoutButton className="mt-2" />
        </Alert>
      )}
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        <TextInput
          autoComplete="email"
          error={emailError}
          id="loginEmail"
          label="Email Address"
          name="email"
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailError('')
          }}
          required
          type="email"
          value={email}
        />
        <PasswordInput
          autoComplete="current-password"
          error={passwordError}
          id="loginPassword"
          label="Password"
          name="password"
          onChange={(event) => {
            setPassword(event.target.value)
            setPasswordError('')
          }}
          required
          value={password}
        />
        <div className="-mt-2 text-right">
          <Link className="text-sm font-medium text-primary hover:text-primary-hover" to="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <Button
          className="w-full"
          disabled={
            submitting ||
            loading ||
            Boolean(pendingUserId) ||
            configurationUnavailable ||
            profileIssue
          }
          type="submit"
        >
          {submitting || pendingUserId ? 'Signing in…' : 'Log in'}
        </Button>
      </form>
    </AuthPageLayout>
  )
}

export default Login
