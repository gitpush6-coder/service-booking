import PageContainer from '../layout/PageContainer.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'
import ServiceCard from './ServiceCard.jsx'
import CatalogState from '../catalog/CatalogState.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

function RelatedServices({ service }) {
  const { services, servicesStatus, servicesError, refreshServices } = useCatalog()
  const related = services
    .filter((item) => item.categoryId === service.categoryId && item.id !== service.id)
    .sort((first, second) => first.id.localeCompare(second.id))
    .slice(0, 3)

  return (
    <SectionContainer className="bg-soft-background">
      <PageContainer>
        <div>
          <h2 className="type-section-title">Related services</h2>
          <p className="type-body mt-2">
            More active listings in this category.
          </p>
        </div>
        <div className="mt-6">
          <CatalogState
            empty={servicesStatus === 'ready' && related.length === 0}
            emptyDescription="There are no other active services in this category."
            emptyTitle="No related services"
            error={servicesError}
            onRetry={refreshServices}
            status={servicesStatus}
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ServiceCard key={item.id} service={item} />
              ))}
            </div>
          </CatalogState>
        </div>
      </PageContainer>
    </SectionContainer>
  )
}

export default RelatedServices
