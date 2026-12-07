import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import LogoutButton from '../auth/LogoutButton.jsx'
import PublicFooter from './PublicFooter.jsx'
import PublicHeader from './PublicHeader.jsx'
import { getDashboardPath } from '../../constants/roles.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'Explore Services', to: '/services' },
  { label: 'Categories', to: '/categories' },
  { label: 'About Us', to: '/about' },
]

const dashboardLabels = {
  customer: 'Customer Dashboard',
  provider: 'Provider Dashboard',
  admin: 'Admin Dashboard',
}

function AccountActions() {
  const { currentUser, loading, profileStatus, role } = useAuth()

  if (loading) {
    return (
      <span className="type-helper" role="status">
        Checking account…
      </span>
    )
  }

  if (!currentUser) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Link className="ui-button ui-button--ghost ui-button--small" to="/login">
          Log in
        </Link>
        <Link className="ui-button ui-button--primary ui-button--small" to="/register">
          Get started
        </Link>
      </div>
    )
  }

  const dashboardPath = profileStatus === 'ready' ? getDashboardPath(role) : null

  if (!dashboardPath) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="type-helper" role="status">
          Account profile unavailable
        </span>
        <LogoutButton />
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link className="ui-button ui-button--ghost ui-button--small" to={dashboardPath}>
        {dashboardLabels[role]}
      </Link>
      <LogoutButton />
    </div>
  )
}

function AnchorScroll() {
  const location = useLocation()
  const previousLocation = useRef(location)

  useEffect(() => {
    const previous = previousLocation.current
    previousLocation.current = location

    if (
      previous.pathname === location.pathname &&
      previous.hash === location.hash &&
      previous.search !== location.search
    ) {
      return
    }

    if (!location.hash) {
      window.scrollTo(0, 0)
      return
    }

    const targetId = location.hash.slice(1)
    const animationFrame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ block: 'start' })
    })
    return () => window.cancelAnimationFrame(animationFrame)
  }, [location.hash, location.key, location.pathname, location.search])

  return null
}

function PublicWebsiteLayout({ children }) {
  const { categories } = useCatalog()
  const footerGroups = [
    {
      title: 'Quick links',
      links: [
        { label: 'Home', to: '/' },
        { label: 'Explore services', to: '/services' },
        { label: 'Browse categories', to: '/categories' },
        { label: 'About the marketplace', to: '/about' },
      ],
    },
    {
      title: 'Explore categories',
      links: categories.map((category) => ({
        label: category.name,
        to: `/services?category=${encodeURIComponent(category.id)}`,
      })),
    },
    {
      title: 'For customers',
      links: [
        { label: 'Log in', to: '/login' },
        { label: 'Create an account', to: '/register' },
      ],
    },
    {
      title: 'For providers',
      links: [{ label: 'Register as a provider', to: '/register' }],
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-main-background">
      <AnchorScroll />
      <PublicHeader actions={<AccountActions />} brand="ServiceBook" navigation={navigation} />
      <main className="flex-1">{children}</main>
      <PublicFooter
        brand="ServiceBook"
        contactContent={<p>Contact details will be added when available.</p>}
        description="Explore active local service listings from our catalog."
        navigationGroups={footerGroups}
      />
    </div>
  )
}

export default PublicWebsiteLayout
