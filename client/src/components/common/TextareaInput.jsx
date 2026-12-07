import FormField from './FormField.jsx'

function TextareaInput({
  id,
  label,
  helperText,
  error,
  required,
  className = '',
  ...props
}) {
  return (
    <FormField
      id={id}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      {({ describedBy, error: hasError }) => (
        <textarea
          aria-describedby={describedBy}
          aria-invalid={hasError ? 'true' : undefined}
          className={`ui-input ${className}`.trim()}
          id={id}
          required={required}
          {...props}
        />
      )}
    </FormField>
  )
}

export default TextareaInput
