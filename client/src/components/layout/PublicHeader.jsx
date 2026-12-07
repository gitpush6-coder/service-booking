import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button.jsx'

function PublicHeader({ brand = 'Service Booking', navigation = [], actions }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-border/90 bg-main-background/95 backdrop-blur-xl">
      <div className="page-container flex min-h-16 items-center justify-between gap-5 py-3">
        <Link
          aria-label={`${brand} home`}
          className="flex shrink-0 items-center gap-2.5 text-base font-bold tracking-tight text-navy"
          to="/"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-amber-500 text-white shadow-sm">
            <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 24 24" width="20">
              <rect height="7" rx="2" width="7" x="3" y="3" />
              <rect height="7" rx="2" width="7" x="14" y="3" />
              <rect height="7" rx="2" width="7" x="3" y="14" />
              <rect height="7" rx="2" width="7" x="14" y="14" />
            </svg>
          </span>
          <span>{brand}</span>
        </Link>

        {navigation.length > 0 && (
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {navigation.map(({ label, to }) => (
              <Link
                className="text-sm font-medium text-secondary-text transition-colors hover:text-navy"
                key={`${label}-${to}`}
                to={to}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {actions ?? <Button size="small">Get started</Button>}
        </div>

        {navigation.length > 0 && (
          <button
            aria-controls="mobile-primary-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="grid size-11 shrink-0 place-items-center rounded-lg border border-border text-navy md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 20 20" width="20">
              {menuOpen ? (
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
              ) : (
                <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
              )}
            </svg>
          </button>
        )}
      </div>

      {navigation.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className={`border-t border-border bg-main-background px-4 py-4 md:hidden ${menuOpen ? '' : 'hidden'}`}
          id="mobile-primary-navigation"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {navigation.map(({ label, to }) => (
              <Link
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-soft-background"
                key={`${label}-${to}`}
                onClick={() => setMenuOpen(false)}
                to={to}
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 border-t border-border pt-3">
              {actions ?? <Button className="w-full">Get started</Button>}
            </div>
          </div>
        </nav>
      )}
    </header>
  )
}

export default PublicHeader
