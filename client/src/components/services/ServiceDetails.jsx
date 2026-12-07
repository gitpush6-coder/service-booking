import Card from '../common/Card.jsx'
import ServiceImage from './ServiceImage.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'
import { formatPrice } from '../../utils/formatPrice.js'

function ServiceDetails({ service }) {
  const { categories } = useCatalog()
  const category = categories.find((item) => item.id === service.categoryId)
  const durationHours = Math.floor(service.duration / 60)
  const durationMinutes = service.duration % 60
  const formattedDuration = [
    durationHours ? `${durationHours} ${durationHours === 1 ? 'hour' : 'hours'}` : '',
    durationMinutes ? `${durationMinutes} min` : '',
  ].filter(Boolean).join(' ')

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <article className="min-w-0">
        <ServiceImage
          alt={service.name}
          categoryId={service.categoryId}
          className="aspect-[16/8] rounded-2xl border border-border"
          serviceId={service.id}
        />

        <div className="mt-7">
          <p className="text-sm font-semibold text-primary">{category?.name ?? 'Service'}</p>
          <h1 className="type-page-title mt-2">{service.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="type-helper">Duration: {formattedDuration}</span>
          </div>
        </div>

        <section className="mt-8">
          <h2 className="type-section-title">Service overview</h2>
          <p className="type-body mt-3">{service.description}</p>
        </section>

        <p className="type-helper mt-8 border-t border-border pt-4">
          The displayed price is indicative. Confirm the service scope and current price before arranging a service.
        </p>
      </article>

      <aside aria-label="Catalog price and provider offers">
        <Card className="lg:sticky lg:top-6">
          <p className="type-helper font-semibold uppercase tracking-wide">Indicative catalog price</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-navy">
            {formatPrice(service.basePrice, service.currency)}
          </p>
          <p className="type-body mt-2 text-sm">
            This catalog price is indicative. Provider offers below show the actual price for each available provider.
          </p>
          <a
            className="ui-button ui-button--outline mt-5 w-full"
            href="#provider-offers-heading"
          >
            Choose a provider offer
          </a>
        </Card>
      </aside>
    </div>
  )
}

export default ServiceDetails
