function EmptyState({ title, description, action, className = '' }) {
  return (
    <div className={`rounded-xl border border-dashed border-border px-6 py-8 text-center ${className}`.trim()}>
      <h3 className="type-card-title">{title}</h3>
      {description && <p className="type-body mt-2">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export default EmptyState
