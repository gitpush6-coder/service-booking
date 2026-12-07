import { Link } from 'react-router-dom'
import CatalogState from '../catalog/CatalogState.jsx'
import PageContainer from '../layout/PageContainer.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'
import ServiceCard from '../services/ServiceCard.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

function PopularServices() {
  const { services, servicesStatus, servicesError, refreshServices } = useCatalog()
  const featuredServices = [...services]
    .sort((first, second) => first.name.localeCompare(second.name))
    .slice(0, 4)

  return (
    <SectionContainer className="bg-soft-background">
      <PageContainer>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">A few places to start</p>
            <h2 className="type-section-title">Available service listings</h2>
            <p className="type-body mt-2 max-w-2xl">
              Active services from the current catalog.
            </p>
          </div>
          <Link className="text-sm font-semibold text-primary hover:text-primary-hover" to="/services">
            Browse all services
          </Link>
        </div>

        <div className="mt-7">
          <CatalogState
            empty={services.length === 0}
            emptyDescription="Add active service documents in Firestore to show them here."
            emptyTitle="No active services"
            error={servicesError}
            loadingContent={
              <div aria-label="Loading services" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" role="status">
                <span className="sr-only">Loading services</span>
                <div className="h-80 animate-pulse rounded-xl bg-card-background" />
                <div className="h-80 animate-pulse rounded-xl bg-card-background" />
                <div className="h-80 animate-pulse rounded-xl bg-card-background" />
                <div className="h-80 animate-pulse rounded-xl bg-card-background" />
              </div>
            }
            onRetry={refreshServices}
            status={servicesStatus}
          >
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {featuredServices.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          </CatalogState>
        </div>
      </PageContainer>
    </SectionContainer>
  )
}

export default PopularServices
