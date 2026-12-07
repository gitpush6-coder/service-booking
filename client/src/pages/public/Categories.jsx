import { Link } from 'react-router-dom'
import CatalogState from '../../components/catalog/CatalogState.jsx'
import CategoryCard from '../../components/categories/CategoryCard.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

function Categories() {
  const { categories, categoryStatus, categoryError, refreshCategories } = useCatalog()

  return (
    <PublicWebsiteLayout>
      <section className="border-b border-border bg-[#FBF7EF]">
        <PageContainer className="py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm">
            <ol className="flex items-center gap-2 text-secondary-text">
              <li><Link className="hover:text-primary" to="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-semibold text-navy">Categories</li>
            </ol>
          </nav>
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-primary">Browse the catalog</p>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-navy sm:text-5xl">
            Find the right category for every task
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-secondary-text">
            Explore active service categories from the marketplace catalog.
          </p>
        </PageContainer>
      </section>

      <SectionContainer>
        <PageContainer>
          <CatalogState
            empty={categories.length === 0}
            emptyDescription="Active categories will appear here when they are available in the catalog."
            emptyTitle="No active categories"
            error={categoryError}
            loadingContent={
              <div aria-label="Loading categories" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status">
                <div className="h-64 animate-pulse rounded-2xl bg-soft-background" />
                <div className="h-64 animate-pulse rounded-2xl bg-soft-background" />
                <div className="h-64 animate-pulse rounded-2xl bg-soft-background" />
              </div>
            }
            onRetry={refreshCategories}
            status={categoryStatus}
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {categories.map((category) => (
                <CategoryCard category={category} key={category.id} />
              ))}
            </div>
          </CatalogState>
        </PageContainer>
      </SectionContainer>
    </PublicWebsiteLayout>
  )
}

export default Categories
