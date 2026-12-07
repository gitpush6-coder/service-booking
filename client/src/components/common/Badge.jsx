const statuses = ['active', 'inactive', 'pending', 'completed', 'cancelled']

function Badge({ status = 'active', children, className = '' }) {
  const safeStatus = statuses.includes(status) ? status : 'inactive'
  const label = children ?? safeStatus.charAt(0).toUpperCase() + safeStatus.slice(1)

  return (
    <span className={`ui-badge ui-badge--${safeStatus} ${className}`.trim()}>
      {label}
    </span>
  )
}

export default Badge
