const variants = ['success', 'warning', 'error']

function Alert({ variant, role = 'status', className = '', children, ...props }) {
  const variantClass = variants.includes(variant) ? `ui-alert--${variant}` : ''

  return (
    <div
      className={`ui-alert ${variantClass} ${className}`.trim()}
      role={role}
      {...props}
    >
      {children}
    </div>
  )
}

export default Alert
