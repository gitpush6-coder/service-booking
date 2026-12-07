import FormField from './FormField.jsx'

function SelectInput({
  id,
  label,
  helperText,
  error,
  required,
  className = '',
  children,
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
        <select
          aria-describedby={describedBy}
          aria-invalid={hasError ? 'true' : undefined}
          className={`ui-input ${className}`.trim()}
          id={id}
          required={required}
          {...props}
        >
          {children}
        </select>
      )}
    </FormField>
  )
}

export default SelectInput
