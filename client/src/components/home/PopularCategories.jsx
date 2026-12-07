import CategoryCard from '../categories/CategoryCard.jsx'
import CatalogState from '../catalog/CatalogState.jsx'
import PageContainer from '../layout/PageContainer.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

function PopularCategories() {
  const { categories, categoryStatus, categoryError, refreshCategories } = useCatalog()

  return (
    <SectionContainer className="scroll-mt-6" id="categories">
      <PageContainer>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">Explore by category</p>
            <h2 className="type-section-title">Services for everyday needs</h2>
            <p className="type-body mt-2 max-w-2xl">
              Browse active service categories.
            </p>
          </div>
          <span className="inline-flex w-fit rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-secondary-text">
            {categoryStatus === 'ready' ? `${categories.length} active categories` : 'Active categories'}
          </span>
        </div>

        <div className="mt-7">
          <CatalogState
            empty={categories.length === 0}
            emptyDescription="Add active category documents in Firestore to show them here."
            emptyTitle="No active categories"
            error={categoryError}
            loadingContent={
              <div aria-label="Loading categories" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status">
                <span className="sr-only">Loading categories</span>
                <div className="h-40 animate-pulse rounded-xl bg-soft-background" />
                <div className="h-40 animate-pulse rounded-xl bg-soft-background" />
                <div className="h-40 animate-pulse rounded-xl bg-soft-background" />
                <div className="h-40 animate-pulse rounded-xl bg-soft-background" />
              </div>
            }
            onRetry={refreshCategories}
            status={categoryStatus}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => (
                <CategoryCard category={category} key={category.id} />
              ))}
            </div>
          </CatalogState>
        </div>
      </PageContainer>
    </SectionContainer>
  )
}

export default PopularCategories
