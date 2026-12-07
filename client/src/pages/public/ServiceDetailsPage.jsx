import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CatalogState from '../../components/catalog/CatalogState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Card from '../../components/common/Card.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'
import RelatedServices from '../../components/services/RelatedServices.jsx'
import ProviderOfferImage from '../../components/services/ProviderOfferImage.jsx'
import ServiceDetails from '../../components/services/ServiceDetails.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'
import {
  fetchActiveServiceById,
  fetchAvailableProviderOffers,
} from '../../services/catalogService.js'
import { formatPrice } from '../../utils/formatPrice.js'
import { getCatalogErrorMessage } from '../../utils/catalogErrors.js'

function ServiceDetailsPage() {
  const { serviceId } = useParams()
  const { categories } = useCatalog()
  const [service, setService] = useState(null)
  const [serviceStatus, setServiceStatus] = useState('loading')
  const [serviceError, setServiceError] = useState('')
  const requestId = useRef(0)
  const [providerOffers, setProviderOffers] = useState([])
  const [providerOffersStatus, setProviderOffersStatus] = useState('loading')
  const [providerOffersError, setProviderOffersError] = useState('')
  const providerOffersRequestId = useRef(0)

  const loadProviderOffers = useCallback(async (activeService) => {
    const currentRequestId = ++providerOffersRequestId.current
    setProviderOffers([])
    setProviderOffersError('')
    setProviderOffersStatus('loading')

    try {
      const offers = await fetchAvailableProviderOffers(activeService)
      if (currentRequestId !== providerOffersRequestId.current) return
      setProviderOffers(offers)
      setProviderOffersStatus('ready')
    } catch (error) {
      if (currentRequestId !== providerOffersRequestId.current) return
      setProviderOffersError(getCatalogErrorMessage(error))
      setProviderOffersStatus('error')

      if (import.meta.env.DEV) {
        console.error('[Catalog] Failed to load public provider offers.', error?.code ?? 'unknown-error')
      }
    }
  }, [])

  const loadService = useCallback(async () => {
    const currentRequestId = ++requestId.current
    providerOffersRequestId.current += 1
    setService(null)
    setServiceError('')
    setServiceStatus('loading')
    setProviderOffers([])
    setProviderOffersError('')
    setProviderOffersStatus('loading')

    try {
      const activeService = await fetchActiveServiceById(serviceId)
      if (currentRequestId !== requestId.current) return
      setService(activeService)
      setServiceStatus('ready')
      if (activeService) {
        void loadProviderOffers(activeService)
      } else {
        setProviderOffersStatus('ready')
      }
    } catch (error) {
      if (currentRequestId !== requestId.current) return
      setServiceError(getCatalogErrorMessage(error))
      setServiceStatus('error')

      if (import.meta.env.DEV) {
        console.error('[Catalog] Failed to load the requested service.', error?.code ?? 'unknown-error')
      }
    }
  }, [loadProviderOffers, serviceId])

  useEffect(() => {
    void loadService()
    return () => {
      requestId.current += 1
      providerOffersRequestId.current += 1
    }
  }, [loadService])

  if (serviceStatus !== 'ready' || !service) {
    return (
      <PublicWebsiteLayout>
        <SectionContainer>
          <PageContainer>
            <nav aria-label="Breadcrumb" className="mb-6 text-sm">
              <ol className="flex items-center gap-2 text-secondary-text">
                <li><Link className="hover:text-primary" to="/">Home</Link></li>
                <li aria-hidden="true">/</li>
                <li><Link className="hover:text-primary" to="/services">Services</Link></li>
              </ol>
            </nav>
            {serviceStatus === 'ready' ? (
              <EmptyState
                action={
                  <Link className="ui-button ui-button--primary" to="/services">
                    Back to services
                  </Link>
                }
                description="This service does not exist or is no longer active. Browse the active catalog instead."
                title="Service not found"
              />
            ) : (
              <CatalogState
                error={serviceError}
                loadingContent={
                  <div aria-label="Loading service" className="space-y-4" role="status">
                    <span className="sr-only">Loading service</span>
                    <div className="h-8 w-2/3 animate-pulse rounded bg-soft-background" />
                    <div className="h-24 animate-pulse rounded-xl bg-soft-background" />
                  </div>
                }
                onRetry={loadService}
                status={serviceStatus}
              />
            )}
          </PageContainer>
        </SectionContainer>
      </PublicWebsiteLayout>
    )
  }

  return (
    <PublicWebsiteLayout>
      <section className="bg-soft-background py-6 sm:py-8">
        <PageContainer>
          <nav aria-label="Breadcrumb" className="text-sm">
            <ol className="flex flex-wrap items-center gap-2 text-secondary-text">
              <li><Link className="hover:text-primary" to="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  className="hover:text-primary"
                  to={`/services?category=${encodeURIComponent(service.categoryId)}`}
                >
                  {categories.find((category) => category.id === service.categoryId)?.name ?? 'Services'}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-navy">{service.name}</li>
            </ol>
          </nav>
        </PageContainer>
      </section>

      <SectionContainer>
        <PageContainer>
          <ServiceDetails key={service.id} service={service} />
        </PageContainer>
      </SectionContainer>
      <SectionContainer>
        <PageContainer>
          <section aria-labelledby="provider-offers-heading">
            <div className="mb-5">
              <p className="type-helper font-semibold uppercase tracking-wide text-primary">
                Local service professionals
              </p>
              <h2 className="type-section-title mt-2" id="provider-offers-heading">
                Available Providers
              </h2>
            </div>
            <CatalogState
              empty={providerOffers.length === 0}
              emptyDescription="No active providers currently offer this service."
              emptyTitle="No provider offers available"
              error={providerOffersError}
              loadingContent={(
                <div
                  aria-label="Loading provider offers"
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  role="status"
                >
                  <span className="sr-only">Loading provider offers</span>
                  <div className="h-40 animate-pulse rounded-xl border border-border bg-soft-background" />
                  <div className="h-40 animate-pulse rounded-xl border border-border bg-soft-background" />
                </div>
              )}
              loadingLabel="Loading provider offers"
              onRetry={() => { void loadProviderOffers(service) }}
              status={providerOffersStatus}
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {providerOffers.map((offer) => (
                  <Card className="h-full" key={offer.providerId}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <ProviderOfferImage
                          businessName={offer.businessName}
                          categoryId={service.categoryId}
                          imageUrl={offer.imageUrl}
                          serviceId={service.id}
                          serviceName={service.name}
                        />
                        <div className="min-w-0">
                          <h3 className="type-card-title">{offer.businessName}</h3>
                          <p className="type-body mt-2 text-secondary-text">
                            {offer.city}, {offer.state}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                        Available
                      </span>
                    </div>
                    <div className="mt-5 border-t border-border pt-4">
                      <p className="type-helper">Provider offer price</p>
                      <p className="mt-1 text-xl font-semibold text-navy">
                        {formatPrice(offer.customPrice, offer.currency)}
                      </p>
                    </div>
                    <Link
                      className="ui-button ui-button--primary mt-5 w-full"
                      to={`/customer/bookings/new/${encodeURIComponent(service.id)}/${encodeURIComponent(offer.providerId)}`}
                    >
                      Book now
                    </Link>
                  </Card>
                ))}
              </div>
            </CatalogState>
          </section>
        </PageContainer>
      </SectionContainer>
      <RelatedServices service={service} />
    </PublicWebsiteLayout>
  )
}

export default ServiceDetailsPage
