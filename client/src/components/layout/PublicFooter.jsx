import { Link } from 'react-router-dom'

function PublicFooter({
  brand = 'Service Booking',
  description,
  navigationGroups = [],
  contactContent,
}) {
  return (
    <footer className="border-t border-border bg-[#F7F4EE]">
      <div className="page-container footer-grid">
        <div>
          <Link className="text-base font-semibold tracking-tight text-navy" to="/">
            {brand}
          </Link>
          {description && <p className="type-helper mt-3 max-w-xs">{description}</p>}
        </div>

        {navigationGroups.map(({ title, links }) => (
          <nav aria-label={title} key={title}>
            <h2 className="type-label">{title}</h2>
            <ul className="mt-3 space-y-2">
              {(links ?? []).map(({ label, to }) => (
                <li key={`${label}-${to}`}>
                  {to ? (
                    <Link className="type-helper hover:text-navy" to={to}>
                      {label}
                    </Link>
                  ) : (
                    <span className="type-helper">{label}</span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="type-label">Contact</h2>
          <div className="type-helper mt-3">{contactContent}</div>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="page-container py-4">
          <p className="type-helper">
            © {new Date().getFullYear()} {brand}
          </p>
        </div>
      </div>
    </footer>
  )
}

export default PublicFooter
