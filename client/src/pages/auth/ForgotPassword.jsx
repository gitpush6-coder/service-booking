import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/common/Alert.jsx'
import Button from '../../components/common/Button.jsx'
import TextInput from '../../components/common/TextInput.jsx'
import AuthPageLayout from '../../components/auth/AuthPageLayout.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { resetUserPassword } from '../../services/authService.js'
import { getAuthErrorMessage, getFirebaseErrorCode } from '../../utils/authErrors.js'
import { isValidEmail } from '../../utils/validation.js'

const resetSuccessMessage =
  'If an account exists for this email, a password reset link has been sent.'

function ForgotPassword() {
  const { profileStatus } = useAuth()
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const normalizedEmail = email.trim()
    const nextEmailError = isValidEmail(normalizedEmail) ? '' : 'Enter a valid email address.'
    setEmailError(nextEmailError)
    setSubmitError('')
    setSuccess('')

    if (nextEmailError) {
      return
    }

    setSubmitting(true)

    try {
      await resetUserPassword(normalizedEmail)
      setSuccess(resetSuccessMessage)
    } catch (error) {
      if (getFirebaseErrorCode(error) === 'auth/user-not-found') {
        setSuccess(resetSuccessMessage)
      } else {
        setSubmitError(getAuthErrorMessage(error, 'We could not send a reset email. Please try again.'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const configurationUnavailable = profileStatus === 'unconfigured'

  return (
    <AuthPageLayout
      description="Enter your email address and we will send password reset instructions if an account is registered."
      footer={
        <p className="type-body text-center">
          Remembered your password?{' '}
          <Link className="font-semibold text-primary hover:text-primary-hover" to="/login">
            Return to log in
          </Link>
        </p>
      }
      title="Reset your password"
    >
      {configurationUnavailable && (
        <Alert className="mb-5" role="alert" variant="error">
          Authentication is unavailable because Firebase is not configured.
        </Alert>
      )}
      {submitError && (
        <Alert className="mb-5" role="alert" variant="error">
          {submitError}
        </Alert>
      )}
      {success && (
        <Alert className="mb-5" variant="success">
          {success}
        </Alert>
      )}
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        <TextInput
          autoComplete="email"
          error={emailError}
          id="resetEmail"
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
        <Button
          className="w-full"
          disabled={submitting || configurationUnavailable}
          type="submit"
        >
          {submitting ? 'Sending instructions…' : 'Send reset link'}
        </Button>
      </form>
    </AuthPageLayout>
  )
}

export default ForgotPassword
