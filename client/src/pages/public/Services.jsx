import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import CatalogState from '../../components/catalog/CatalogState.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PageHeading from '../../components/layout/PageHeading.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'
import ServiceCard from '../../components/services/ServiceCard.jsx'
import ServiceFilters from '../../components/services/ServiceFilters.jsx'
import ServiceSearch from '../../components/services/ServiceSearch.jsx'
import ServiceSort from '../../components/services/ServiceSort.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

const sortValues = ['recommended', 'price-asc', 'price-desc']

function Services() {
  const { services, servicesStatus, servicesError, refreshServices } = useCatalog()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const location = searchParams.get('location') ?? ''
  const categoryId = searchParams.get('category') ?? ''
  const requestedSort = searchParams.get('sort') ?? 'recommended'
  const sortBy = sortValues.includes(requestedSort) ? requestedSort : 'recommended'
  const normalizedQuery = query.trim().toLocaleLowerCase()

  const matchingServices = useMemo(() => {
    const filtered = services.filter((service) => {
      const matchesQuery =
        !normalizedQuery ||
        service.name.toLocaleLowerCase().includes(normalizedQuery) ||
        service.description.toLocaleLowerCase().includes(normalizedQuery)
      const matchesCategory = !categoryId || service.categoryId === categoryId

      return matchesQuery && matchesCategory
    })

    return filtered.sort((first, second) => {
      if (sortBy === 'price-asc') return first.basePrice - second.basePrice
      if (sortBy === 'price-desc') return second.basePrice - first.basePrice
      return first.name.localeCompare(second.name)
    })
  }, [categoryId, normalizedQuery, services, sortBy])

  function updateFilters(updates) {
    const nextParams = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value) nextParams.set(key, value)
      else nextParams.delete(key)
    })
    setSearchParams(nextParams)
  }

  function handleSearch({ query: nextQuery, location: nextLocation }) {
    updateFilters({ q: nextQuery, location: nextLocation })
  }

  function clearFilters() {
    setSearchParams({})
  }

  return (
    <PublicWebsiteLayout>
      <section className="border-b border-border bg-[#FBF7EF] py-9 sm:py-12">
        <PageContainer>
          <nav aria-label="Breadcrumb" className="mb-5 text-sm">
            <ol className="flex flex-wrap items-center gap-2 text-secondary-text">
              <li><Link className="hover:text-primary" to="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-navy">Services</li>
            </ol>
          </nav>
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-primary">Service catalog</p>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-navy sm:text-5xl">Explore Services</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-secondary-text">
            Explore active listings from the current service catalog.
          </p>
          {servicesStatus === 'ready' && (
            <p className="type-helper mt-4">
              {matchingServices.length} matching {matchingServices.length === 1 ? 'service' : 'services'}.
            </p>
          )}
        </PageContainer>
      </section>

      <SectionContainer>
        <PageContainer>
          <div className="grid gap-5 rounded-2xl border border-border bg-card-background p-4 shadow-sm sm:p-5 lg:grid-cols-[minmax(0,1fr)_13rem_13rem] lg:items-end">
            <ServiceSearch
              idPrefix="listing-search"
              initialLocation={location}
              initialQuery={query}
              onSearch={handleSearch}
            />
            <ServiceFilters
              onCategoryChange={(value) => updateFilters({ category: value })}
              selectedCategory={categoryId}
            />
            <ServiceSort
              onSortChange={(value) => updateFilters({ sort: value === 'recommended' ? '' : value })}
              sortBy={sortBy}
            />
          </div>

          {location && (
            <p className="type-helper mt-4">
              Location preference: <span className="font-medium text-navy">{location}</span>. Catalog results are not location-filtered.
            </p>
          )}

          <div className="mt-7">
            <CatalogState
              empty={matchingServices.length === 0}
              emptyContent={
                <EmptyState
                  action={
                    <Button onClick={clearFilters} variant="outline">
                      Clear filters
                    </Button>
                  }
                  description={services.length === 0
                    ? 'There are no active services in the catalog yet.'
                    : 'Try another search term or category, or clear the current filters.'}
                  title={services.length === 0 ? 'No active services' : 'No services match these filters'}
                />
              }
              error={servicesError}
              loadingContent={
                <div aria-label="Loading services" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" role="status">
                  <span className="sr-only">Loading services</span>
                  <div className="h-80 animate-pulse rounded-xl bg-soft-background" />
                  <div className="h-80 animate-pulse rounded-xl bg-soft-background" />
                  <div className="h-80 animate-pulse rounded-xl bg-soft-background" />
                </div>
              }
              onRetry={refreshServices}
              status={servicesStatus}
            >
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {matchingServices.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            </CatalogState>
          </div>
        </PageContainer>
      </SectionContainer>
    </PublicWebsiteLayout>
  )
}

export default Services
