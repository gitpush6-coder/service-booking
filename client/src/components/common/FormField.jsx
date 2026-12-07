function FormField({ id, label, helperText, error, required = false, children, className = '' }) {
  const describedBy = error ? `${id}-error` : helperText ? `${id}-help` : undefined

  return (
    <div className={`ui-field ${className}`.trim()}>
      <label className="type-label" htmlFor={id}>
        {label}
        {required && <span aria-hidden="true" className="ml-1 text-error">*</span>}
      </label>
      {typeof children === 'function' ? children({ describedBy, error }) : children}
      {error ? (
        <p className="type-helper text-error" id={`${id}-error`}>
          {error}
        </p>
      ) : (
        helperText && (
          <p className="type-helper" id={`${id}-help`}>
            {helperText}
          </p>
        )
      )}
    </div>
  )
}

export default FormField
