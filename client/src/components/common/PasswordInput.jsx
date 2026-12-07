import { useState } from 'react'
import FormField from './FormField.jsx'

function PasswordInput({ id, label, helperText, error, required, className = '', ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <FormField
      id={id}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      {({ describedBy, error: hasError }) => (
        <div className="relative">
          <input
            aria-describedby={describedBy}
            aria-invalid={hasError ? 'true' : undefined}
            className={`ui-input pr-16 ${className}`.trim()}
            id={id}
            required={required}
            type={visible ? 'text' : 'password'}
            {...props}
          />
          <button
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-1 py-1 text-xs font-semibold text-secondary-text hover:text-navy"
            onClick={() => setVisible((previous) => !previous)}
            type="button"
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
      )}
    </FormField>
  )
}

export default PasswordInput
