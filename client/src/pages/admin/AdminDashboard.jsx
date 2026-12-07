import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/common/Alert.jsx'
import Badge from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import LogoutButton from '../../components/auth/LogoutButton.jsx'
import AdminCatalogManager from '../../components/admin/AdminCatalogManager.jsx'
import AdminPagedTable from '../../components/admin/AdminPagedTable.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  fetchAdminCustomersPage,
  fetchAdminOverviewCounts,
  fetchAdminProvidersPage,
} from '../../services/adminService.js'
import { getAdminErrorMessage } from '../../utils/adminErrors.js'
import '../../styles/dashboard.css'

const navigationItems = [
  { id: 'overview', label: 'Dashboard', icon: 'dashboard' },
  { id: 'customers', label: 'Customers', icon: 'customers' },
  { id: 'providers', label: 'Providers', icon: 'providers' },
  { id: 'categories', label: 'Categories', icon: 'categories' },
  { id: 'services', label: 'Services', icon: 'services' },
]

const customerColumns = [
  {
    key: 'name',
    label: 'Full name',
    render: (customer) => (
      <span className="font-semibold text-slate-900">{customer.fullName}</span>
    ),
  },
  { key: 'email', label: 'Email', render: (customer) => customer.email },
  {
    key: 'role',
    label: 'Role',
    render: (customer) => (
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
        {customer.role}
      </span>
    ),
  },
  {
    key: 'created',
    label: 'Created',
    render: (customer) => formatDate(customer.createdAt),
  },
]

const providerColumns = [
  {
    key: 'businessName',
    label: 'Provider',
    render: (provider) => (
      <div className="max-w-sm">
        <p className="font-semibold text-slate-900">{provider.businessName}</p>
        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{provider.description}</p>
      </div>
    ),
  },
  {
    key: 'location',
    label: 'Location',
    render: (provider) => (
      <span className="font-medium text-slate-700">{`${provider.city}, ${provider.state}`}</span>
    ),
  },
  {
    key: 'active',
    label: 'Listing',
    render: (provider) => (
      <Badge
        className={`ring-1 ring-inset ${provider.isActive ? 'ring-emerald-700/10' : 'ring-slate-500/10'}`}
        status={provider.isActive ? 'active' : 'inactive'}
      >
        {provider.isActive ? 'Active' : 'Inactive'}
      </Badge>
    ),
  },
  {
    key: 'verified',
    label: 'Verification',
    render: (provider) => (
      <Badge
        className={`ring-1 ring-inset ${provider.isVerified ? 'ring-emerald-700/10' : 'ring-slate-500/10'}`}
        status={provider.isVerified ? 'active' : 'inactive'}
      >
        {provider.isVerified ? 'Verified' : 'Not verified'}
      </Badge>
    ),
  },
]

const overviewItems = [
  { id: 'customers', label: 'Total Customers', icon: 'customers' },
  { id: 'providers', label: 'Total Providers', icon: 'providers' },
  { id: 'categories', label: 'Total Categories', icon: 'categories' },
  { id: 'services', label: 'Total Services', icon: 'services' },
]

const iconContent = {
  brand: (
    <>
      <rect height="7" rx="1.5" width="7" x="3" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="3" />
      <rect height="7" rx="1.5" width="7" x="3" y="14" />
      <rect height="7" rx="1.5" width="7" x="14" y="14" />
    </>
  ),
  dashboard: (
    <>
      <rect height="8" rx="2" width="8" x="3" y="3" />
      <rect height="5" rx="2" width="8" x="13" y="3" />
      <rect height="5" rx="2" width="8" x="3" y="13" />
      <rect height="8" rx="2" width="8" x="13" y="10" />
    </>
  ),
  customers: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  providers: (
    <>
      <rect height="18" rx="2" width="18" x="3" y="3" />
      <path d="M9 21V9h6v12M3 9h18M7 6h.01M17 6h.01" />
    </>
  ),
  categories: (
    <>
      <rect height="7" rx="1.5" width="7" x="3" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="3" />
      <rect height="7" rx="1.5" width="7" x="3" y="14" />
      <rect height="7" rx="1.5" width="7" x="14" y="14" />
    </>
  ),
  services: (
    <>
      <rect height="14" rx="2" width="18" x="3" y="7" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
    </>
  ),
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </>
  ),
  menu: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </>
  ),
  close: (
    <>
      <path d="m18 6-12 12M6 6l12 12" />
    </>
  ),
}

function AdminIcon({ name, className = '' }) {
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
      {iconContent[name]}
    </svg>
  )
}

function AdminSidebar({ activeSection, onSelect, userProfile, onClose, className = '' }) {
  return (
    <aside
      aria-label="Admin dashboard navigation"
      aria-modal={onClose ? 'true' : undefined}
      className={`border-r border-slate-200 bg-white ${className}`.trim()}
      id={onClose ? 'admin-mobile-navigation' : undefined}
      role={onClose ? 'dialog' : undefined}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[4.75rem] items-center justify-between border-b border-slate-100 px-5">
          <Link className="flex min-w-0 items-center gap-3" to="/">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500 text-white shadow-sm shadow-amber-900/15">
              <AdminIcon className="size-5" name="brand" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[1.05rem] font-bold tracking-tight text-slate-900">
                ServiceBook
              </span>
              <span className="mt-0.5 block text-[0.625rem] font-bold uppercase tracking-[0.16em] text-slate-400">
                Admin workspace
              </span>
            </span>
          </Link>
          {onClose && (
            <button
              aria-label="Close admin navigation"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              onClick={onClose}
              type="button"
            >
              <AdminIcon className="size-5" name="close" />
            </button>
          )}
        </div>

        <div className="px-4 pb-2 pt-7">
          <p className="px-3 text-[0.68rem] font-bold uppercase tracking-[0.15em] text-slate-400">
            Workspace
          </p>
          <nav aria-label="Dashboard sections" className="mt-3 space-y-1">
            {navigationItems.map((item) => {
              const isActive = activeSection === item.id
              return (
                <button
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm shadow-slate-900/10'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  type="button"
                >
                  <AdminIcon
                    className={`size-[1.125rem] shrink-0 ${
                      isActive ? 'text-amber-300' : 'text-slate-400 group-hover:text-slate-700'
                    }`}
                    name={item.icon}
                  />
                  <span>{item.label}</span>
                  {isActive && <span className="ml-auto size-1.5 rounded-full bg-amber-300" />}
                </button>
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
                <span className="mt-0.5 block text-xs text-slate-500">Administrator</span>
              </span>
            </div>
          )}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 px-2">
            <AdminIcon className="ml-1 size-[1.125rem] shrink-0 text-slate-400" name="logout" />
            <LogoutButton className="min-w-0 flex-1" fullWidth />
          </div>
        </div>
      </div>
    </aside>
  )
}

function formatDate(timestamp) {
  if (!timestamp) return '—'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(timestamp.toDate())
}

function Overview() {
  const [counts, setCounts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    fetchAdminOverviewCounts()
      .then((result) => {
        if (active) setCounts(result)
      })
      .catch((loadError) => {
        if (active) setError(getAdminErrorMessage(loadError, 'load dashboard totals'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [retryKey])

  return (
    <section aria-labelledby="admin-overview-heading">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900" id="admin-overview-heading">
            Overview
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Read-only totals for customer, provider, category, and service records.
          </p>
        </div>
        <span className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:mt-0">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Record totals
        </span>
      </div>

      {error && (
        <Alert className="mt-5" variant="error" role="alert">
          {error}
          <Button className="ml-3" onClick={() => setRetryKey((current) => current + 1)} variant="outline">
            Retry
          </Button>
        </Alert>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overviewItems.map((item) => {
          const result = counts?.[item.id]
          return (
            <Card
              className="group min-h-36 overflow-hidden border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6"
              key={item.id}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-500">{item.label}</p>
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                  <AdminIcon className="size-5" name={item.icon} />
                </span>
              </div>
              <p
                aria-live="polite"
                className="mt-5 text-3xl font-bold tracking-tight tabular-nums text-slate-900"
                role="status"
              >
                {loading ? '…' : result?.count ?? '—'}
              </p>
              {!loading && result?.error && (
                <p className="mt-2 text-xs leading-5 text-error">
                  This total could not be loaded. Check the admin read permission.
                </p>
              )}
            </Card>
          )
        })}
      </div>
      <Alert className="mt-6 border-amber-200 bg-amber-50/70 text-amber-900" variant="warning">
        Booking records and booking counts are not shown in this dashboard.
      </Alert>
    </section>
  )
}

function AdminDashboard() {
  const { userProfile } = useAuth()
  const [activeSection, setActiveSection] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const selectedItem = navigationItems.find((item) => item.id === activeSection)

  useEffect(() => {
    if (!mobileNavOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileNavOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileNavOpen])

  let content
  if (activeSection === 'overview') {
    content = <Overview />
  } else if (activeSection === 'customers') {
    content = (
      <section aria-labelledby="admin-customers-heading">
        <h2 className="text-xl font-bold tracking-tight text-slate-900" id="admin-customers-heading">
          Customers
        </h2>
        <p className="mb-5 mt-1 text-sm leading-6 text-slate-500">Customer profile access is read-only.</p>
        <AdminPagedTable
          columns={customerColumns}
          emptyDescription="Customer profiles will appear here when available."
          emptyTitle="No customers found"
          fetchPage={fetchAdminCustomersPage}
          searchPlaceholder="Search customers by name…"
        />
      </section>
    )
  } else if (activeSection === 'providers') {
    content = (
      <section aria-labelledby="admin-providers-heading">
        <h2 className="text-xl font-bold tracking-tight text-slate-900" id="admin-providers-heading">
          Providers
        </h2>
        <p className="mb-5 mt-1 text-sm leading-6 text-slate-500">
          Public provider profiles only. Private contact and address data are not accessible here.
        </p>
        <AdminPagedTable
          columns={providerColumns}
          emptyDescription="Public provider profiles will appear here when available."
          emptyTitle="No providers found"
          fetchPage={fetchAdminProvidersPage}
          searchPlaceholder="Search providers by business name…"
        />
      </section>
    )
  } else {
    content = (
      <AdminCatalogManager
        key={activeSection}
        kind={activeSection === 'categories' ? 'category' : 'service'}
      />
    )
  }

  return (
    <div className="dashboard-shell min-h-screen bg-slate-50 text-slate-900">
      <div className="sticky top-0 z-30 flex h-[4.25rem] items-center justify-between border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur lg:hidden sm:px-6">
        <Link className="flex items-center gap-2.5" to="/">
          <span className="grid size-9 place-items-center rounded-lg bg-amber-500 text-white">
            <AdminIcon className="size-[1.125rem]" name="brand" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900">ServiceBook</span>
        </Link>
        <button
          aria-controls="admin-mobile-navigation"
          aria-expanded={mobileNavOpen}
          aria-label={mobileNavOpen ? 'Close admin navigation' : 'Open admin navigation'}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          onClick={() => setMobileNavOpen((current) => !current)}
          type="button"
        >
          <AdminIcon className="size-[1.125rem]" name={mobileNavOpen ? 'close' : 'menu'} />
          Menu
        </button>
      </div>

      <AdminSidebar
        activeSection={activeSection}
        className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] lg:flex"
        onSelect={setActiveSection}
        userProfile={userProfile}
      />

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close admin navigation"
            className="absolute inset-0 h-full w-full bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
            type="button"
          />
          <AdminSidebar
            activeSection={activeSection}
            className="relative z-10 h-full w-80 max-w-[calc(100vw_-_2.5rem)] shadow-2xl"
            onClose={() => setMobileNavOpen(false)}
            onSelect={(section) => {
              setActiveSection(section)
              setMobileNavOpen(false)
            }}
            userProfile={userProfile}
          />
        </div>
      )}

      <div className="min-w-0 lg:pl-[17rem]">
        <main className="mx-auto min-h-screen w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
          <header className="mb-7 flex flex-col gap-5 border-b border-slate-200 pb-6 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-amber-700">
                <span className="size-1.5 rounded-full bg-amber-500" />
                Administrator workspace
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Signed in{userProfile?.fullName ? ` as ${userProfile.fullName}` : ''}. Manage public marketplace
                records without access to private customer/provider data or bookings.
              </p>
            </div>
            <div className="hidden shrink-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex">
              <span className="grid size-10 place-items-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">
                {userProfile?.fullName?.trim().charAt(0).toUpperCase() || 'A'}
              </span>
              <span>
                <span className="block max-w-48 truncate text-sm font-semibold text-slate-800">
                  {userProfile?.fullName || 'Administrator'}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">Admin account</span>
              </span>
            </div>
          </header>

          <section
            aria-label={`${selectedItem?.label ?? 'Admin'} content`}
            className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7"
          >
            {content}
          </section>
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard
