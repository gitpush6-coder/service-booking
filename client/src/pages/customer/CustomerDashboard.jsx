import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import LogoutButton from '../../components/auth/LogoutButton.jsx'
import Badge from '../../components/common/Badge.jsx'
import Card from '../../components/common/Card.jsx'
import CustomerBookingsSection from '../../components/bookings/CustomerBookingsSection.jsx'
import PageHeading from '../../components/layout/PageHeading.jsx'
import { USER_ROLES } from '../../constants/roles.js'
import { useAuth } from '../../context/AuthContext.jsx'
import '../../styles/dashboard.css'

const dashboardNavigation = [
  { label: 'Overview', to: '/customer/dashboard#overview', icon: 'overview' },
  { label: 'My Bookings', to: '/customer/dashboard#recent-bookings', icon: 'bookings' },
  { label: 'My Profile', to: '/customer/dashboard#profile', icon: 'profile' },
  { label: 'Explore Services', to: '/services', icon: 'explore' },
]

const customerIconContent = {
  brand: (
    <>
      <rect height="7" rx="1.5" width="7" x="3" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="3" />
      <rect height="7" rx="1.5" width="7" x="3" y="14" />
      <rect height="7" rx="1.5" width="7" x="14" y="14" />
    </>
  ),
  overview: (
    <>
      <rect height="8" rx="2" width="8" x="3" y="3" />
      <rect height="5" rx="2" width="8" x="13" y="3" />
      <rect height="5" rx="2" width="8" x="3" y="13" />
      <rect height="8" rx="2" width="8" x="13" y="10" />
    </>
  ),
  bookings: (
    <>
      <rect height="18" rx="2" width="18" x="3" y="4" />
      <path d="M16 2v4M8 2v4M3 10h18M8 14h3M8 18h6" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </>
  ),
  explore: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4M11 8v6M8 11h6" />
    </>
  ),
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m18 6-12 12M6 6l12 12" />,
}

function CustomerIcon({ name, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {customerIconContent[name]}
    </svg>
  )
}

function CustomerSidebar({ activeTo, userProfile, onClose, onNavigate, className = '' }) {
  return (
    <aside
      aria-label="Customer dashboard navigation"
      aria-modal={onClose ? 'true' : undefined}
      className={`border-r border-slate-200 bg-white ${className}`.trim()}
      id={onClose ? 'customer-mobile-navigation' : undefined}
      role={onClose ? 'dialog' : undefined}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[4.75rem] items-center justify-between border-b border-slate-100 px-5">
          <Link className="flex min-w-0 items-center gap-3" to="/">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500 text-white shadow-sm shadow-amber-900/15">
              <CustomerIcon className="size-5" name="brand" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[1.05rem] font-bold tracking-tight text-slate-900">
                ServiceBook
              </span>
              <span className="mt-0.5 block text-[0.625rem] font-bold uppercase tracking-[0.16em] text-slate-400">
                Customer workspace
              </span>
            </span>
          </Link>
          {onClose && (
            <button
              aria-label="Close customer navigation"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              onClick={onClose}
              type="button"
            >
              <CustomerIcon className="size-5" name="close" />
            </button>
          )}
        </div>

        <div className="px-4 pb-2 pt-7">
          <p className="px-3 text-[0.68rem] font-bold uppercase tracking-[0.15em] text-slate-400">
            Workspace
          </p>
          <nav aria-label="Customer dashboard" className="mt-3 space-y-1">
            {dashboardNavigation.map((item) => {
              const isActive = activeTo === item.to
              return (
                <Link
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm shadow-slate-900/10'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  key={item.label}
                  onClick={onNavigate}
                  to={item.to}
                >
                  <CustomerIcon
                    className={`size-[1.125rem] shrink-0 ${
                      isActive ? 'text-amber-300' : 'text-slate-400 group-hover:text-slate-700'
                    }`}
                    name={item.icon}
                  />
                  <span>{item.label}</span>
                  {isActive && <span className="ml-auto size-1.5 rounded-full bg-amber-300" />}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-100 p-4">
          {userProfile?.fullName && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">
                {userProfile.fullName.trim().charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-800">
                  {userProfile.fullName}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">Customer account</span>
              </span>
            </div>
          )}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 px-2">
            <CustomerIcon className="ml-1 size-[1.125rem] shrink-0 text-slate-400" name="logout" />
            <LogoutButton className="min-w-0 flex-1" fullWidth />
          </div>
        </div>
      </div>
    </aside>
  )
}

function CustomerDashboard() {
  const { currentUser, userProfile } = useAuth()
  const location = useLocation()
  const previousLocation = useRef(location)
  const activeTo = location.pathname === '/services'
    ? '/services'
    : `${location.pathname}${location.hash || '#overview'}`
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const fullName = userProfile?.fullName?.trim() || currentUser?.displayName || 'Customer'
  const email = userProfile?.email || currentUser?.email || 'Email unavailable'
  const role = userProfile?.role || USER_ROLES.CUSTOMER

  useEffect(() => {
    const previous = previousLocation.current
    previousLocation.current = location

    if (
      previous.pathname === location.pathname
      && previous.hash === location.hash
      && previous.search !== location.search
    ) {
      return undefined
    }

    if (!location.hash) {
      window.scrollTo(0, 0)
      return undefined
    }

    const targetId = location.hash.slice(1)
    const animationFrame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ block: 'start' })
    })
    return () => window.cancelAnimationFrame(animationFrame)
  }, [location.hash, location.key, location.pathname, location.search])

  useEffect(() => {
    if (!mobileNavOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileNavOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileNavOpen])

  return (
    <div className="dashboard-shell min-h-screen bg-slate-50 text-slate-900">
      <div className="sticky top-0 z-30 flex h-[4.25rem] items-center justify-between border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur lg:hidden sm:px-6">
        <Link className="flex items-center gap-2.5" to="/">
          <span className="grid size-9 place-items-center rounded-lg bg-amber-500 text-white">
            <CustomerIcon className="size-[1.125rem]" name="brand" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900">ServiceBook</span>
        </Link>
        <button
          aria-controls="customer-mobile-navigation"
          aria-expanded={mobileNavOpen}
          aria-label={mobileNavOpen ? 'Close customer navigation' : 'Open customer navigation'}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          onClick={() => setMobileNavOpen((current) => !current)}
          type="button"
        >
          <CustomerIcon className="size-[1.125rem]" name={mobileNavOpen ? 'close' : 'menu'} />
          Menu
        </button>
      </div>

      <CustomerSidebar
        activeTo={activeTo}
        className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] lg:flex"
        onNavigate={() => setMobileNavOpen(false)}
        userProfile={userProfile}
      />

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close customer navigation"
            className="absolute inset-0 h-full w-full bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
            type="button"
          />
          <CustomerSidebar
            activeTo={activeTo}
            className="relative z-10 h-full w-80 max-w-[calc(100vw_-_2.5rem)] shadow-2xl"
            onClose={() => setMobileNavOpen(false)}
            onNavigate={() => setMobileNavOpen(false)}
            userProfile={userProfile}
          />
        </div>
      )}

      <div className="min-w-0 lg:pl-[17rem]">
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
          <section className="scroll-mt-24" id="overview">
            <PageHeading
              action={
                <Link className="ui-button ui-button--primary shadow-sm" to="/services">
                  Explore services
                </Link>
              }
              className="mb-7 gap-4 border-b border-slate-200 pb-6 sm:mb-8"
              description="Manage your account, review booking requests, and explore services."
              eyebrow="Customer dashboard"
              title={`Welcome, ${fullName}`}
            />
          </section>

          <section aria-labelledby="summary-title" className="mt-8">
            <div className="mb-4 border-b border-slate-100 pb-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                Account snapshot
              </p>
              <h2 className="text-xl font-bold tracking-tight text-slate-900" id="summary-title">
                At a glance
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">My bookings</p>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                    <CustomerIcon className="size-5" name="bookings" />
                  </span>
                </div>
                <Link
                  className="mt-4 inline-block text-sm font-semibold text-primary hover:text-primary-hover"
                  to="/customer/dashboard#recent-bookings"
                >
                  View booking requests
                </Link>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Review status and manage eligible cancellations.
                </p>
              </Card>
              <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">Account role</p>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                    <CustomerIcon className="size-5" name="profile" />
                  </span>
                </div>
                <div className="mt-4">
                  <Badge>{role === USER_ROLES.CUSTOMER ? 'Customer' : role}</Badge>
                </div>
                <p className="mt-1 text-xs leading-5 text-slate-500">Your account is signed in.</p>
              </Card>
              <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">Profile access</p>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                    <CustomerIcon className="size-5" name="profile" />
                  </span>
                </div>
                <p className="mt-4 text-xl font-bold tracking-tight text-slate-900">Read-only</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Profile updates are not available in this phase.
                </p>
              </Card>
            </div>
          </section>

          <section
            aria-labelledby="profile-title"
            className="mt-8 scroll-mt-24"
            id="profile"
          >
            <div className="mb-5 border-b border-slate-100 pb-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                Account details
              </p>
              <h2 className="text-xl font-bold tracking-tight text-slate-900" id="profile-title">
                My profile
              </h2>
            </div>
            <Card className="border-slate-200 p-5 shadow-sm sm:p-6">
              <p className="text-sm leading-6 text-slate-500">
                These details come from your customer account and cannot be changed here.
              </p>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Full name
                  </dt>
                  <dd className="mt-1 break-words text-sm font-semibold text-slate-900">{fullName}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Email address
                  </dt>
                  <dd className="mt-1 break-all text-sm font-semibold text-slate-900">{email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Account role
                  </dt>
                  <dd className="mt-1 text-sm font-semibold capitalize text-slate-900">{role}</dd>
                </div>
              </dl>
            </Card>
          </section>

          <CustomerBookingsSection />
        </main>
      </div>
    </div>
  )
}

export default CustomerDashboard
