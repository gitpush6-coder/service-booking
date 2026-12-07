import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import MarketplaceIcon from '../common/MarketplaceIcon.jsx'
import CatalogState from '../catalog/CatalogState.jsx'
import PageContainer from '../layout/PageContainer.jsx'
import ServiceSearch from '../services/ServiceSearch.jsx'
import ServiceImage from '../services/ServiceImage.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

function HeroSection() {
  const [providerNotice, setProviderNotice] = useState(false)
  const { categories, categoryStatus, categoryError, refreshCategories } = useCatalog()

  return (
    <section className="overflow-hidden border-b border-border bg-[#FBF7EF] py-12 sm:py-16 lg:py-20">
      <PageContainer className="grid grid-cols-1 min-w-0 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        <div className="min-w-0">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-primary">
            Home services, made easier to explore
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-navy sm:text-5xl lg:text-[3.75rem]">
            Find Trusted Professionals for Every Need
          </h1>
          <p className="type-body mt-4 max-w-2xl text-base">
            Book reliable local service providers for your home, lifestyle, and everyday needs - all in one place.
          </p>

          <div className="mt-7 rounded-xl border border-border bg-card-background p-4 shadow-sm sm:p-5">
            <ServiceSearch idPrefix="home-search" locationEnabled />
            <p className="type-helper mt-3">
              Location is a search preference only; this prototype does not detect or filter by location.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link className="ui-button ui-button--primary" to="/services">
              Explore services
            </Link>
            <Button onClick={() => setProviderNotice(true)} variant="outline">
              Become a provider
            </Button>
          </div>
          {providerNotice && (
            <Alert className="mt-4 max-w-lg" role="status">
              Provider registration will be available in a later phase.
            </Alert>
          )}
        </div>

        <aside
          aria-labelledby="hero-categories-heading"
          className="rounded-2xl border border-border bg-card-background p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="type-helper font-semibold uppercase tracking-[0.1em]">
                Start with a category
              </p>
              <h2 className="type-section-title mt-2" id="hero-categories-heading">
                Everyday help, all in one place
              </h2>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-soft-background text-accent">
              <MarketplaceIcon name="beauty" size={20} />
            </span>
          </div>
          <div className="mt-6">
            <CatalogState
              empty={categories.length === 0}
              emptyDescription="Active categories will appear here when the catalog is available."
              emptyTitle="No active categories"
              error={categoryError}
              loadingContent={
                <div aria-label="Loading categories" className="grid grid-cols-1 gap-3" role="status">
                  <span className="sr-only">Loading categories</span>
                  <div className="h-[4.25rem] animate-pulse rounded-lg bg-soft-background" />
                  <div className="h-[4.25rem] animate-pulse rounded-lg bg-soft-background" />
                  <div className="h-[4.25rem] animate-pulse rounded-lg bg-soft-background" />
                </div>
              }
              onRetry={refreshCategories}
              status={categoryStatus}
            >
              <div className="grid grid-cols-1 gap-3">
                {categories.slice(0, 3).map((category) => (
                  <Link
                    className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary hover:bg-soft-background"
                    key={category.id}
                    to={`/services?category=${encodeURIComponent(category.id)}`}
                  >
                    <ServiceImage
                      alt=""
                      categoryId={category.id}
                      className="size-12 shrink-0 rounded-lg"
                      iconSize={20}
                    />
                    <span className="min-w-0">
                      <span className="block type-label">{category.name}</span>
                      <span className="mt-0.5 block truncate type-helper">{category.description}</span>
                    </span>
                    <span aria-hidden="true" className="ml-auto text-secondary-text">&gt;</span>
                  </Link>
                ))}
              </div>
            </CatalogState>
          </div>
          <Link className="mt-5 inline-flex text-sm font-semibold text-primary hover:text-primary-hover" to="/categories">
            View all categories
          </Link>
        </aside>
      </PageContainer>
    </section>
  )
}

export default HeroSection
