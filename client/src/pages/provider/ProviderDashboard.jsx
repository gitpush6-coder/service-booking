import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Alert from '../../components/common/Alert.jsx'
import Badge from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import PageHeading from '../../components/layout/PageHeading.jsx'
import LogoutButton from '../../components/auth/LogoutButton.jsx'
import SelectInput from '../../components/common/SelectInput.jsx'
import TextareaInput from '../../components/common/TextareaInput.jsx'
import TextInput from '../../components/common/TextInput.jsx'
import ServiceImageUrlField from '../../components/provider/ServiceImageUrlField.jsx'
import ProviderBookingsSection from '../../components/bookings/ProviderBookingsSection.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'
import {
  createProviderServiceListing,
  fetchProviderPrivateProfile,
  fetchProviderProfile,
  fetchProviderServiceListings,
  saveProviderBusinessProfile,
  setProviderServiceAvailability,
  updateProviderServiceListing,
} from '../../services/providerService.js'
import { getCatalogErrorMessage } from '../../utils/catalogErrors.js'
import { formatPrice } from '../../utils/formatPrice.js'
import { isValidUnsplashImageUrl } from '../../utils/unsplashImageUrl.js'
import '../../styles/dashboard.css'

const navigation = [
  { label: 'Overview', to: '/provider/dashboard#overview', icon: 'overview' },
  { label: 'Booking requests', to: '/provider/dashboard#booking-requests', icon: 'bookings' },
  { label: 'Business profile', to: '/provider/dashboard#business-profile', icon: 'profile' },
  { label: 'Service listings', to: '/provider/dashboard#service-listings', icon: 'listings' },
  { label: 'Explore services', to: '/services', icon: 'explore' },
]

const providerIconContent = {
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
      <path d="M5 21a7 7 0 0 1 14 0M19 8h3M20.5 6.5v3" />
    </>
  ),
  listings: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="3.5" cy="6" r=".5" />
      <circle cx="3.5" cy="12" r=".5" />
      <circle cx="3.5" cy="18" r=".5" />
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

function ProviderIcon({ name, className = '' }) {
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
      {providerIconContent[name]}
    </svg>
  )
}

function ProviderSidebar({ activeTo, userProfile, onClose, onNavigate, className = '' }) {
  return (
    <aside
      aria-label="Provider dashboard navigation"
      aria-modal={onClose ? 'true' : undefined}
      className={`border-r border-slate-200 bg-white ${className}`.trim()}
      id={onClose ? 'provider-mobile-navigation' : undefined}
      role={onClose ? 'dialog' : undefined}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[4.75rem] items-center justify-between border-b border-slate-100 px-5">
          <Link className="flex min-w-0 items-center gap-3" to="/">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500 text-white shadow-sm shadow-amber-900/15">
              <ProviderIcon className="size-5" name="brand" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[1.05rem] font-bold tracking-tight text-slate-900">
                ServiceBook
              </span>
              <span className="mt-0.5 block text-[0.625rem] font-bold uppercase tracking-[0.16em] text-slate-400">
                Provider workspace
              </span>
            </span>
          </Link>
          {onClose && (
            <button
              aria-label="Close provider navigation"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              onClick={onClose}
              type="button"
            >
              <ProviderIcon className="size-5" name="close" />
            </button>
          )}
        </div>

        <div className="px-4 pb-2 pt-7">
          <p className="px-3 text-[0.68rem] font-bold uppercase tracking-[0.15em] text-slate-400">
            Workspace
          </p>
          <nav aria-label="Provider dashboard" className="mt-3 space-y-1">
            {navigation.map((item) => {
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
                  <ProviderIcon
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
                <span className="mt-0.5 block text-xs text-slate-500">Provider account</span>
              </span>
            </div>
          )}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 px-2">
            <ProviderIcon className="ml-1 size-[1.125rem] shrink-0 text-slate-400" name="logout" />
            <LogoutButton className="min-w-0 flex-1" fullWidth />
          </div>
        </div>
      </div>
    </aside>
  )
}

const emptyProfileForm = {
  businessName: '',
  description: '',
  city: '',
  state: '',
  phone: '',
  line1: '',
  line2: '',
  addressCity: '',
  addressState: '',
  pincode: '',
  country: '',
}

function logProviderError(operation, error) {
  if (import.meta.env.DEV) {
    console.error(`[Provider] ${operation} failed.`, error?.code ?? 'unknown-error')
  }
}

function getProviderErrorMessage(error, fallback) {
  if (error?.code === 'permission-denied' || error?.code === 'firestore/permission-denied') {
    return 'Firestore rules do not currently allow this provider operation. Review and publish the Phase 9 rules.'
  }
  if (error?.code === 'provider-service/already-exists') {
    return 'You already have a listing for this service.'
  }
  if (error?.code === 'provider-service/service-unavailable') {
    return 'This catalog service is no longer available for new listings.'
  }
  if (error?.code === 'provider/profile-inactive') {
    return 'Your provider profile is inactive. Contact the project administrator before adding a service.'
  }

  return fallback
}

function toPriceInput(amountMinor) {
  return (amountMinor / 100).toFixed(2)
}

function parsePriceInput(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim())
  if (!match) return null

  const amountMinor = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(amountMinor) ? amountMinor : null
}

function getProfileCompletion(providerProfile, privateProfile) {
  const address = privateProfile?.address
  const requiredValues = [
    providerProfile?.businessName,
    providerProfile?.description,
    providerProfile?.city,
    providerProfile?.state,
    privateProfile?.phone,
    address?.line1,
    address?.city,
    address?.state,
    address?.pincode,
    address?.country,
  ]
  const completed = requiredValues.filter(
    (value) => typeof value === 'string' && value.trim().length > 0,
  ).length

  return {
    completed,
    total: requiredValues.length,
    percentage: Math.round((completed / requiredValues.length) * 100),
  }
}

function ProviderDashboard() {
  const { currentUser, userProfile } = useAuth()
  const location = useLocation()
  const {
    categories,
    categoryStatus,
    services,
    servicesStatus,
    servicesError,
    refreshServices,
  } = useCatalog()
  const providerId = currentUser?.uid
  const providerName = userProfile?.fullName?.trim() || currentUser?.displayName || 'Provider'
  const activeTo = location.pathname === '/services'
    ? '/services'
    : `${location.pathname}${location.hash || '#overview'}`
  const previousLocation = useRef(location)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [providerProfile, setProviderProfile] = useState(null)
  const [privateProfile, setPrivateProfile] = useState(null)
  const [profileStatus, setProfileStatus] = useState('loading')
  const [profileError, setProfileError] = useState('')
  const [profileForm, setProfileForm] = useState(emptyProfileForm)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileSaveMessage, setProfileSaveMessage] = useState('')
  const [profileSaveError, setProfileSaveError] = useState('')
  const [listings, setListings] = useState([])
  const [listingsStatus, setListingsStatus] = useState('loading')
  const [listingsError, setListingsError] = useState('')
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [priceInput, setPriceInput] = useState('')
  const [newListingDescription, setNewListingDescription] = useState('')
  const [newListingImageUrl, setNewListingImageUrl] = useState('')
  const [savingListing, setSavingListing] = useState(false)
  const [listingActionMessage, setListingActionMessage] = useState('')
  const [listingActionError, setListingActionError] = useState('')
  const [editingServiceId, setEditingServiceId] = useState('')
  const [editPriceInput, setEditPriceInput] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editImageUrl, setEditImageUrl] = useState('')
  const [savingServiceId, setSavingServiceId] = useState('')

  const refreshProfile = useCallback(async () => {
    if (!providerId) return

    setProfileStatus('loading')
    setProfileError('')
    try {
      const [nextProviderProfile, nextPrivateProfile] = await Promise.all([
        fetchProviderProfile(providerId),
        fetchProviderPrivateProfile(providerId),
      ])
      setProviderProfile(nextProviderProfile)
      setPrivateProfile(nextPrivateProfile)
      setProfileForm({
        businessName: nextProviderProfile?.businessName ?? '',
        description: nextProviderProfile?.description ?? '',
        city: nextProviderProfile?.city ?? '',
        state: nextProviderProfile?.state ?? '',
        phone: nextPrivateProfile?.phone ?? '',
        line1: nextPrivateProfile?.address?.line1 ?? '',
        line2: nextPrivateProfile?.address?.line2 ?? '',
        addressCity: nextPrivateProfile?.address?.city ?? '',
        addressState: nextPrivateProfile?.address?.state ?? '',
        pincode: nextPrivateProfile?.address?.pincode ?? '',
        country: nextPrivateProfile?.address?.country ?? '',
      })
      setProfileStatus('ready')
    } catch (error) {
      logProviderError('Loading the provider profile', error)
      setProfileError(getProviderErrorMessage(
        error,
        'We could not load your business profile. Check your connection and try again.',
      ))
      setProfileStatus('error')
    }
  }, [providerId])

  const refreshListings = useCallback(async () => {
    if (!providerId) return

    setListingsStatus('loading')
    setListingsError('')
    try {
      setListings(await fetchProviderServiceListings(providerId))
      setListingsStatus('ready')
    } catch (error) {
      logProviderError('Loading provider service listings', error)
      setListingsError(getProviderErrorMessage(
        error,
        'We could not load your service listings. Check your connection and try again.',
      ))
      setListingsStatus('error')
    }
  }, [providerId])

  useEffect(() => {
    void refreshProfile()
    void refreshListings()
  }, [refreshListings, refreshProfile])

  const completion = useMemo(
    () => getProfileCompletion(providerProfile, privateProfile),
    [providerProfile, privateProfile],
  )
  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const servicesById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services],
  )
  const listedServiceIds = useMemo(
    () => new Set(listings.map((listing) => listing.serviceId)),
    [listings],
  )
  const availableServices = useMemo(
    () => services.filter((service) => !listedServiceIds.has(service.id)),
    [listedServiceIds, services],
  )
  const activeListingCount = listings.filter((listing) => listing.isAvailable).length
  const inactiveListingCount = listings.length - activeListingCount
  const accountStatus = !providerProfile
    ? 'Profile not set up'
    : providerProfile.isActive
      ? 'Active'
      : 'Inactive'
  const verificationStatus = privateProfile?.verificationStatus
    ? privateProfile.verificationStatus.charAt(0).toUpperCase()
      + privateProfile.verificationStatus.slice(1)
    : 'Pending setup'
  const canManageListings = Boolean(
    providerProfile?.isActive && privateProfile && profileStatus === 'ready',
  )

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

  function updateProfileForm(field, value) {
    setProfileForm((current) => ({ ...current, [field]: value }))
    setProfileSaveMessage('')
    setProfileSaveError('')
  }

  async function handleSaveProfile(event) {
    event.preventDefault()
    setSavingProfile(true)
    setProfileSaveMessage('')
    setProfileSaveError('')

    try {
      await saveProviderBusinessProfile({
        providerId,
        businessName: profileForm.businessName,
        description: profileForm.description,
        city: profileForm.city,
        state: profileForm.state,
        phone: profileForm.phone,
        address: {
          line1: profileForm.line1,
          line2: profileForm.line2,
          city: profileForm.addressCity,
          state: profileForm.addressState,
          pincode: profileForm.pincode,
          country: profileForm.country,
        },
      })
      setProfileSaveMessage('Your business profile has been saved.')
      await refreshProfile()
    } catch (error) {
      logProviderError('Saving the provider profile', error)
      setProfileSaveError(getProviderErrorMessage(
        error,
        'We could not save your business profile. Please try again.',
      ))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleCreateListing(event) {
    event.preventDefault()
    setListingActionMessage('')
    setListingActionError('')

    const customPrice = parsePriceInput(priceInput)
    if (customPrice === null) {
      setListingActionError('Enter a non-negative price with up to two decimal places.')
      return
    }
    if (newListingImageUrl && !isValidUnsplashImageUrl(newListingImageUrl)) return

    setSavingListing(true)
    try {
      await createProviderServiceListing({
        providerId,
        serviceId: selectedServiceId,
        customPrice,
        description: newListingDescription,
        imageUrl: newListingImageUrl,
      })
      setListingActionMessage('Your service listing has been added.')
      setSelectedServiceId('')
      setPriceInput('')
      setNewListingDescription('')
      setNewListingImageUrl('')
      await refreshListings()
    } catch (error) {
      logProviderError('Creating a provider service listing', error)
      setListingActionError(getProviderErrorMessage(
        error,
        'We could not add this service. Please try again.',
      ))
    } finally {
      setSavingListing(false)
    }
  }

  function startEditingListing(listing) {
    setEditingServiceId(listing.serviceId)
    setEditPriceInput(toPriceInput(listing.customPrice))
    setEditDescription(listing.description ?? '')
    setEditImageUrl(listing.imageUrl ?? '')
    setListingActionMessage('')
    setListingActionError('')
  }

  async function handleUpdateListing(event, listing) {
    event.preventDefault()
    setListingActionMessage('')
    setListingActionError('')

    const customPrice = parsePriceInput(editPriceInput)
    if (customPrice === null) {
      setListingActionError('Enter a non-negative price with up to two decimal places.')
      return
    }
    if (editImageUrl && !isValidUnsplashImageUrl(editImageUrl)) return

    setSavingServiceId(listing.serviceId)
    try {
      await updateProviderServiceListing({
        providerId,
        serviceId: listing.serviceId,
        customPrice,
        description: editDescription,
        imageUrl: editImageUrl,
      })
      setEditingServiceId('')
      setListingActionMessage('Your listing has been updated.')
      await refreshListings()
    } catch (error) {
      logProviderError('Updating a provider service listing', error)
      setListingActionError(getProviderErrorMessage(
        error,
        'We could not update this listing. Please try again.',
      ))
    } finally {
      setSavingServiceId('')
    }
  }

  async function handleToggleAvailability(listing) {
    setListingActionMessage('')
    setListingActionError('')
    setSavingServiceId(listing.serviceId)
    try {
      await setProviderServiceAvailability({
        providerId,
        serviceId: listing.serviceId,
        isAvailable: !listing.isAvailable,
      })
      setListingActionMessage(
        listing.isAvailable ? 'Your listing has been deactivated.' : 'Your listing is active.',
      )
      await refreshListings()
    } catch (error) {
      logProviderError('Changing provider service availability', error)
      setListingActionError(getProviderErrorMessage(
        error,
        'We could not change this listing. Please try again.',
      ))
    } finally {
      setSavingServiceId('')
    }
  }

  return (
    <div className="dashboard-shell min-h-screen bg-slate-50 text-slate-900">
      <div className="sticky top-0 z-30 flex h-[4.25rem] items-center justify-between border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur lg:hidden sm:px-6">
        <Link className="flex items-center gap-2.5" to="/">
          <span className="grid size-9 place-items-center rounded-lg bg-amber-500 text-white">
            <ProviderIcon className="size-[1.125rem]" name="brand" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900">ServiceBook</span>
        </Link>
        <button
          aria-controls="provider-mobile-navigation"
          aria-expanded={mobileNavOpen}
          aria-label={mobileNavOpen ? 'Close provider navigation' : 'Open provider navigation'}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          onClick={() => setMobileNavOpen((current) => !current)}
          type="button"
        >
          <ProviderIcon className="size-[1.125rem]" name={mobileNavOpen ? 'close' : 'menu'} />
          Menu
        </button>
      </div>

      <ProviderSidebar
        activeTo={activeTo}
        className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] lg:flex"
        onNavigate={() => setMobileNavOpen(false)}
        userProfile={userProfile}
      />

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close provider navigation"
            className="absolute inset-0 h-full w-full bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
            type="button"
          />
          <ProviderSidebar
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
                  description="Manage your business profile and the services you offer."
                  eyebrow="Provider dashboard"
                  title={`Welcome, ${providerName}`}
                />
              </section>

              <ProviderBookingsSection />

              <section aria-labelledby="account-overview-title" className="mt-8 scroll-mt-24">
                <div className="mb-4 flex items-end justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                      Your marketplace presence
                    </p>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900" id="account-overview-title">
                      Account overview
                    </h2>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-500">Provider account</p>
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                        <ProviderIcon className="size-5" name="profile" />
                      </span>
                    </div>
                    <p className="mt-4 text-xl font-bold tracking-tight text-slate-900">{accountStatus}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Status from your public provider profile.</p>
                  </Card>
                  <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-500">Verification review</p>
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                        <ProviderIcon className="size-5" name="profile" />
                      </span>
                    </div>
                    <p className="mt-4 text-xl font-bold capitalize tracking-tight text-slate-900">
                      {verificationStatus}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Public verified badge: {providerProfile?.isVerified ? 'Verified' : 'Not verified'}
                    </p>
                  </Card>
                  <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-500">Active listings</p>
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                        <ProviderIcon className="size-5" name="listings" />
                      </span>
                    </div>
                    <p className="mt-4 text-xl font-bold tracking-tight text-slate-900">
                      {listingsStatus === 'loading' ? 'Loading…' : listingsStatus === 'ready' ? activeListingCount : 'Unavailable'}
                    </p>
                    {listingsStatus === 'error' && <p className="mt-1 text-xs leading-5 text-slate-500">{listingsError}</p>}
                  </Card>
                  <Card className="group min-h-36 min-w-0 border-slate-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-500">Inactive listings</p>
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:bg-amber-100">
                        <ProviderIcon className="size-5" name="listings" />
                      </span>
                    </div>
                    <p className="mt-4 text-xl font-bold tracking-tight text-slate-900">
                      {listingsStatus === 'loading' ? 'Loading…' : listingsStatus === 'ready' ? inactiveListingCount : 'Unavailable'}
                    </p>
                    {listingsStatus === 'error' && (
                      <Button className="mt-2" onClick={refreshListings} size="small" variant="outline">
                        Retry
                      </Button>
                    )}
                  </Card>
                </div>
              </section>

              <section aria-labelledby="profile-completion-title" className="mt-6">
                <Card className="border-slate-200 p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-bold tracking-tight text-slate-900" id="profile-completion-title">
                        Business profile completion
                      </h2>
                      <p className="mt-1 text-sm leading-5 text-slate-500">
                        Based on {completion.completed} of {completion.total} required profile details.
                      </p>
                    </div>
                    <p className="text-sm font-bold tabular-nums text-amber-700">
                      {profileStatus === 'loading' ? 'Loading…' : `${completion.percentage}%`}
                    </p>
                  </div>
                  <div
                    aria-label={`${completion.percentage}% profile complete`}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={profileStatus === 'ready' ? completion.percentage : 0}
                    className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                  >
                    <div
                      className="h-full rounded-full bg-amber-500 transition-[width]"
                      style={{ width: `${profileStatus === 'ready' ? completion.percentage : 0}%` }}
                    />
                  </div>
                </Card>
              </section>

              <section
                aria-labelledby="business-profile-title"
                className="mt-8 scroll-mt-24"
                id="business-profile"
              >
                <div className="mb-5 border-b border-slate-100 pb-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                    Profile details
                  </p>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900" id="business-profile-title">
                    Business profile
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Public details and private contact/address details are saved separately.
                  </p>
                </div>

                {profileStatus === 'loading' && (
                  <Card className="border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500" role="status">Loading your provider profile…</p>
                  </Card>
                )}
                {profileStatus === 'error' && (
                  <Card className="border-slate-200 shadow-sm">
                    <Alert role="alert" variant="error">{profileError}</Alert>
                    <Button className="mt-4" onClick={refreshProfile} variant="outline">
                      Retry
                    </Button>
                  </Card>
                )}
                {profileStatus === 'ready' && (
                  <Card className="border-slate-200 p-4 shadow-sm sm:p-6">
                    {profileSaveMessage && (
                      <Alert className="mb-4" variant="success">{profileSaveMessage}</Alert>
                    )}
                    {profileSaveError && (
                      <Alert className="mb-4" role="alert" variant="error">{profileSaveError}</Alert>
                    )}
                    {!providerProfile && (
                      <Alert className="mb-4" variant="warning">
                        Save your business profile to create service listings.
                      </Alert>
                    )}
                    <form className="grid min-w-0 gap-5" onSubmit={handleSaveProfile}>
                      <div>
                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                          Public business details
                        </h3>
                        <p className="mt-1 text-sm leading-5 text-slate-500">
                          Phone numbers and full street addresses are not stored in the public profile.
                        </p>
                      </div>
                      <TextInput
                        id="providerBusinessName"
                        label="Business name"
                        maxLength={120}
                        minLength={2}
                        onChange={(event) => updateProfileForm('businessName', event.target.value)}
                        required
                        value={profileForm.businessName}
                      />
                      <TextareaInput
                        id="providerBusinessDescription"
                        label="Business description"
                        maxLength={2000}
                        onChange={(event) => updateProfileForm('description', event.target.value)}
                        required
                        value={profileForm.description}
                      />
                      <div className="grid gap-5 sm:grid-cols-2">
                        <TextInput
                          id="providerBusinessCity"
                          label="Public service city"
                          maxLength={100}
                          onChange={(event) => updateProfileForm('city', event.target.value)}
                          required
                          value={profileForm.city}
                        />
                        <TextInput
                          id="providerBusinessState"
                          label="Public service state"
                          maxLength={100}
                          onChange={(event) => updateProfileForm('state', event.target.value)}
                          required
                          value={profileForm.state}
                        />
                      </div>

                      <div className="border-t border-slate-200 pt-5">
                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                          Private provider contact
                        </h3>
                        <p className="mt-1 text-sm leading-5 text-slate-500">
                          Only you can read these details from your provider profile.
                        </p>
                      </div>
                      <TextInput
                        autoComplete="tel"
                        id="providerPhone"
                        label="Phone number"
                        maxLength={30}
                        minLength={7}
                        onChange={(event) => updateProfileForm('phone', event.target.value)}
                        required
                        type="tel"
                        value={profileForm.phone}
                      />
                      <TextInput
                        autoComplete="address-line1"
                        id="providerAddressLine1"
                        label="Address line 1"
                        maxLength={200}
                        onChange={(event) => updateProfileForm('line1', event.target.value)}
                        required
                        value={profileForm.line1}
                      />
                      <TextInput
                        autoComplete="address-line2"
                        id="providerAddressLine2"
                        label="Address line 2 (optional)"
                        maxLength={200}
                        onChange={(event) => updateProfileForm('line2', event.target.value)}
                        value={profileForm.line2}
                      />
                      <div className="grid gap-5 sm:grid-cols-2">
                        <TextInput
                          autoComplete="address-level2"
                          id="providerAddressCity"
                          label="Address city"
                          maxLength={100}
                          onChange={(event) => updateProfileForm('addressCity', event.target.value)}
                          required
                          value={profileForm.addressCity}
                        />
                        <TextInput
                          autoComplete="address-level1"
                          id="providerAddressState"
                          label="Address state"
                          maxLength={100}
                          onChange={(event) => updateProfileForm('addressState', event.target.value)}
                          required
                          value={profileForm.addressState}
                        />
                        <TextInput
                          autoComplete="postal-code"
                          id="providerAddressPincode"
                          label="Postal code"
                          maxLength={20}
                          onChange={(event) => updateProfileForm('pincode', event.target.value)}
                          required
                          value={profileForm.pincode}
                        />
                        <TextInput
                          autoComplete="country"
                          id="providerAddressCountry"
                          label="Country code or name"
                          maxLength={56}
                          minLength={2}
                          onChange={(event) => updateProfileForm('country', event.target.value)}
                          required
                          value={profileForm.country}
                        />
                      </div>
                      <div>
                        <Button className="shadow-sm" disabled={savingProfile} type="submit">
                          {savingProfile ? 'Saving profile…' : 'Save business profile'}
                        </Button>
                      </div>
                    </form>
                  </Card>
                )}
              </section>

              <section
                aria-labelledby="service-listings-title"
                className="mt-8 scroll-mt-24"
                id="service-listings"
              >
                <div className="mb-5 border-b border-slate-100 pb-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                    Your services
                  </p>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900" id="service-listings-title">
                    Manage services
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Add active catalog services and set your own price in INR.
                  </p>
                </div>

                {listingActionMessage && (
                  <Alert className="mb-4" variant="success">{listingActionMessage}</Alert>
                )}
                {listingActionError && (
                  <Alert className="mb-4" role="alert" variant="error">{listingActionError}</Alert>
                )}

                <Card className="border-slate-200 p-4 shadow-sm sm:p-6">
                  {servicesStatus === 'loading' && (
                    <p className="text-sm text-slate-500" role="status">Loading active catalog services…</p>
                  )}
                  {servicesStatus === 'error' && (
                    <>
                      <Alert role="alert" variant="error">
                        {servicesError || getCatalogErrorMessage()}
                      </Alert>
                      <Button className="mt-4" onClick={refreshServices} variant="outline">
                        Retry catalog
                      </Button>
                    </>
                  )}
                  {servicesStatus === 'ready' && !canManageListings && (
                    <EmptyState
                      description="Complete and save your provider profile before creating service listings."
                      title="Provider profile setup required"
                    />
                  )}
                  {servicesStatus === 'ready' && canManageListings && services.length === 0 && (
                    <EmptyState
                      description="Active catalog services will appear here when available."
                      title="No active catalog services"
                    />
                  )}
                  {servicesStatus === 'ready'
                    && canManageListings
                    && services.length > 0
                    && availableServices.length === 0 && (
                      <EmptyState
                        description="You already have a listing for every active catalog service."
                        title="No additional services to add"
                      />
                  )}
                  {servicesStatus === 'ready'
                    && canManageListings
                    && availableServices.length > 0 && (
                      <form className="grid min-w-0 gap-5" onSubmit={handleCreateListing}>
                        <SelectInput
                          id="providerServiceChoice"
                          label="Catalog service"
                          onChange={(event) => setSelectedServiceId(event.target.value)}
                          required
                          value={selectedServiceId}
                        >
                          <option value="">Select a service</option>
                          {availableServices.map((service) => (
                            <option key={service.id} value={service.id}>
                              {service.name}
                            </option>
                          ))}
                        </SelectInput>
                        <TextInput
                          id="providerServicePrice"
                          label="Your price (INR)"
                          min="0"
                          onChange={(event) => setPriceInput(event.target.value)}
                          required
                          step="0.01"
                          type="number"
                          value={priceInput}
                        />
                        <TextareaInput
                          id="providerServiceDescription"
                          label="Offer description (optional)"
                          maxLength={1000}
                          onChange={(event) => setNewListingDescription(event.target.value)}
                          value={newListingDescription}
                        />
                        <ServiceImageUrlField
                          id="providerServiceImageUrl"
                          onChange={setNewListingImageUrl}
                          value={newListingImageUrl}
                        />
                        <div>
                          <Button className="shadow-sm" disabled={savingListing} type="submit">
                            {savingListing ? 'Adding service…' : 'Add service listing'}
                          </Button>
                        </div>
                      </form>
                  )}
                </Card>
              </section>

              <section aria-labelledby="my-listings-title" className="mt-8 scroll-mt-24">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
                      Listing management
                    </p>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900" id="my-listings-title">
                      My service listings
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Your offers and listing availability.
                    </p>
                  </div>
                  {listingsStatus === 'ready' && (
                    <p className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                      {listings.length} listing{listings.length === 1 ? '' : 's'}
                    </p>
                  )}
                </div>

                {listingsStatus === 'loading' && (
                  <Card className="border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500" role="status">Loading your service listings…</p>
                  </Card>
                )}
                {listingsStatus === 'error' && (
                  <Card className="border-slate-200 shadow-sm">
                    <Alert role="alert" variant="error">{listingsError}</Alert>
                    <Button className="mt-4" onClick={refreshListings} variant="outline">
                      Retry
                    </Button>
                  </Card>
                )}
                {listingsStatus === 'ready' && listings.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 sm:px-8">
                    <EmptyState
                      description="Add an active catalog service above to create your first provider offer."
                      title="You have no service listings yet"
                    />
                  </div>
                )}
                {listingsStatus === 'ready' && listings.length > 0 && (
                  <div className="grid gap-4">
                    {listings.map((listing) => {
                      const service = servicesById.get(listing.serviceId)
                      const category = service ? categoriesById.get(service.categoryId) : null
                      const isEditing = editingServiceId === listing.serviceId
                      const isSaving = savingServiceId === listing.serviceId

                      return (
                        <Card
                          as="article"
                          className="min-w-0 border-slate-200 p-4 shadow-sm transition hover:border-amber-200 hover:shadow-md sm:p-6"
                          key={listing.id}
                        >
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Service</p>
                              <h3 className="mt-1 break-words text-base font-bold tracking-tight text-slate-900">
                                {service?.name ?? 'Catalog service unavailable'}
                              </h3>
                              <p className="mt-1 text-sm text-slate-500">
                                Category: {category?.name ?? 'Unavailable'}
                              </p>
                            </div>
                            <Badge status={listing.isAvailable ? 'active' : 'inactive'}>
                              {listing.isAvailable ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>

                          {!isEditing ? (
                            <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  Your offered price
                                </p>
                                <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                                  {formatPrice(listing.customPrice, listing.currency)}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  className="border-slate-200 shadow-sm"
                                  disabled={isSaving}
                                  onClick={() => startEditingListing(listing)}
                                  size="small"
                                  variant="outline"
                                >
                                  Edit
                                </Button>
                                <Button
                                  className="shadow-sm"
                                  disabled={isSaving}
                                  onClick={() => void handleToggleAvailability(listing)}
                                  size="small"
                                  variant="secondary"
                                >
                                  {isSaving
                                    ? 'Updating…'
                                    : listing.isAvailable
                                      ? 'Deactivate'
                                      : 'Activate'}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <form
                              className="mt-4 grid min-w-0 gap-4 border-t border-slate-100 pt-4"
                              onSubmit={(event) => handleUpdateListing(event, listing)}
                            >
                              <TextInput
                                id={`edit-price-${listing.serviceId}`}
                                label="Your price (INR)"
                                min="0"
                                onChange={(event) => setEditPriceInput(event.target.value)}
                                required
                                step="0.01"
                                type="number"
                                value={editPriceInput}
                              />
                              <TextareaInput
                                id={`edit-description-${listing.serviceId}`}
                                label="Offer description (optional)"
                                maxLength={1000}
                                onChange={(event) => setEditDescription(event.target.value)}
                                value={editDescription}
                              />
                              <ServiceImageUrlField
                                id={`edit-image-url-${listing.serviceId}`}
                                onChange={setEditImageUrl}
                                value={editImageUrl}
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button className="shadow-sm" disabled={isSaving} size="small" type="submit">
                                  {isSaving ? 'Saving…' : 'Save changes'}
                                </Button>
                                <Button
                                  className="border-slate-200"
                                  disabled={isSaving}
                                  onClick={() => setEditingServiceId('')}
                                  size="small"
                                  type="button"
                                  variant="outline"
                                >
                                  Cancel
                                </Button>
                              </div>
                            </form>
                          )}
                        </Card>
                      )
                    })}
                  </div>
                )}
              </section>

              {categoryStatus === 'error' && (
                <p className="type-helper mt-5">
                  Catalog category labels are currently unavailable; service listings remain visible.
                </p>
              )}
        </main>
      </div>
    </div>
  )
}

export default ProviderDashboard
