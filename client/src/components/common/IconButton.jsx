function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      aria-label={label}
      className={`ui-icon-button ${className}`.trim()}
      type="button"
      {...props}
    >
      {children}
    </button>
  )
}

export default IconButton
