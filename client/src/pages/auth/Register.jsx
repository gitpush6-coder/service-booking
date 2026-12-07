import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alert from '../../components/common/Alert.jsx'
import Button from '../../components/common/Button.jsx'
import PasswordInput from '../../components/common/PasswordInput.jsx'
import SelectInput from '../../components/common/SelectInput.jsx'
import TextInput from '../../components/common/TextInput.jsx'
import AuthPageLayout from '../../components/auth/AuthPageLayout.jsx'
import LogoutButton from '../../components/auth/LogoutButton.jsx'
import { REGISTRATION_ROLES, getDashboardPath } from '../../constants/roles.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { registerUser } from '../../services/authService.js'
import { getAuthErrorMessage } from '../../utils/authErrors.js'
import { isValidEmail } from '../../utils/validation.js'

function Register() {
  const navigate = useNavigate()
  const { currentUser, loading, profileStatus, userProfile, refreshUserProfile } = useAuth()
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: REGISTRATION_ROLES[0],
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && !submitting && profileStatus === 'ready' && userProfile) {
      const path = getDashboardPath(userProfile.role)
      if (path) navigate(path, { replace: true })
    }
  }, [loading, navigate, profileStatus, submitting, userProfile])

  function updateField(event) {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value }))
    setFieldErrors((previous) => ({ ...previous, [name]: '' }))
    setSubmitError('')
  }

  function validate() {
    const errors = {}
    const fullName = values.fullName.trim()
    const email = values.email.trim()

    if (fullName.length < 2 || fullName.length > 100) {
      errors.fullName = 'Enter a full name between 2 and 100 characters.'
    }
    if (!isValidEmail(email)) {
      errors.email = 'Enter a valid email address.'
    }
    if (values.password.length < 8 || values.password.length > 128) {
      errors.password = 'Use a password between 8 and 128 characters.'
    }
    if (values.confirmPassword !== values.password) {
      errors.confirmPassword = 'The passwords do not match.'
    }
    if (!REGISTRATION_ROLES.includes(values.role)) {
      errors.role = 'Choose Customer or Service Provider.'
    }

    return errors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const errors = validate()
    setFieldErrors(errors)
    setSubmitError('')

    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting(true)

    try {
      await registerUser(values)
      const profile = await refreshUserProfile()

      if (!profile || profile.role !== values.role) {
        setSubmitError(
          'Your account was created, but its profile could not be verified. Dashboard access is disabled; contact the project administrator.',
        )
        return
      }

      const path = getDashboardPath(profile.role)
      if (!path) {
        setSubmitError('Your account role could not be verified. Dashboard access is disabled.')
        return
      }

      navigate(path, { replace: true, state: { accountCreated: true } })
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  const configurationUnavailable = profileStatus === 'unconfigured'

  return (
    <AuthPageLayout
      description="Create an account to continue as a customer or service provider."
      footer={
        <p className="type-body text-center">
          Already have an account?{' '}
          <Link className="font-semibold text-primary hover:text-primary-hover" to="/login">
            Log in
          </Link>
        </p>
      }
      title="Create your account"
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
      {currentUser && profileStatus !== 'ready' && profileStatus !== 'loading' && (
        <Alert className="mb-5" role="alert" variant="warning">
          Your signed-in account does not have a verified profile. No dashboard access will be granted.
          <LogoutButton className="mt-2" />
        </Alert>
      )}
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        <TextInput
          autoComplete="name"
          error={fieldErrors.fullName}
          id="fullName"
          label="Full Name"
          maxLength={100}
          name="fullName"
          onChange={updateField}
          required
          value={values.fullName}
        />
        <TextInput
          autoComplete="email"
          error={fieldErrors.email}
          id="registerEmail"
          label="Email Address"
          name="email"
          onChange={updateField}
          required
          type="email"
          value={values.email}
        />
        <PasswordInput
          autoComplete="new-password"
          error={fieldErrors.password}
          helperText="Use at least 8 characters."
          id="registerPassword"
          label="Password"
          maxLength={128}
          name="password"
          onChange={updateField}
          required
          value={values.password}
        />
        <PasswordInput
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          id="confirmPassword"
          label="Confirm Password"
          maxLength={128}
          name="confirmPassword"
          onChange={updateField}
          required
          value={values.confirmPassword}
        />
        <SelectInput
          error={fieldErrors.role}
          id="accountType"
          label="Account Type"
          name="role"
          onChange={updateField}
          required
          value={values.role}
        >
          <option value={REGISTRATION_ROLES[0]}>Customer</option>
          <option value={REGISTRATION_ROLES[1]}>Service Provider</option>
        </SelectInput>
        <Button
          className="w-full"
          disabled={submitting || loading || configurationUnavailable || Boolean(currentUser)}
          type="submit"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthPageLayout>
  )
}

export default Register
