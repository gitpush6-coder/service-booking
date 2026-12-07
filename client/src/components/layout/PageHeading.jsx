function PageHeading({ eyebrow, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between ${className}`.trim()}>
      <div className="max-w-3xl">
        {eyebrow && (
          <p className="mb-2 text-sm font-semibold text-primary">{eyebrow}</p>
        )}
        <h1 className="type-page-title">{title}</h1>
        {description && <p className="type-body mt-3">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export default PageHeading
