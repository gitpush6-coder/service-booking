import { useState } from 'react'
import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { getAuthErrorMessage } from '../../utils/authErrors.js'

function LogoutButton({ className = '', fullWidth = false }) {
  const { logout } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setLoading(true)
    setError('')

    try {
      await logout()
    } catch (logoutError) {
      setError(getAuthErrorMessage(logoutError, 'We could not sign you out. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={className}>
      <Button
        className={fullWidth ? 'w-full' : ''}
        disabled={loading}
        onClick={handleLogout}
        size="small"
        variant="ghost"
      >
        {loading ? 'Signing out…' : 'Log out'}
      </Button>
      {error && (
        <p className="type-helper text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default LogoutButton
