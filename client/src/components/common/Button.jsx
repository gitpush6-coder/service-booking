const variants = {
  primary: 'ui-button--primary',
  secondary: 'ui-button--secondary',
  outline: 'ui-button--outline',
  ghost: 'ui-button--ghost',
}

function Button({
  variant = 'primary',
  size = 'default',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const variantClass = variants[variant] ?? variants.primary
  const sizeClass = size === 'small' ? 'ui-button--small' : ''

  return (
    <button
      className={`ui-button ${variantClass} ${sizeClass} ${className}`.trim()}
      type={type}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
