import { Link } from 'react-router-dom'
import Card from '../common/Card.jsx'
import ServiceImage from './ServiceImage.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'
import { formatPrice } from '../../utils/formatPrice.js'

function ServiceCard({ service }) {
  const { categories } = useCatalog()
  const category = categories.find((item) => item.id === service.categoryId)

  return (
    <Card
      as={Link}
      className="group h-full overflow-hidden rounded-2xl p-0 transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg"
      to={`/services/${service.id}`}
      variant="service"
    >
      <div className="relative aspect-[16/10] bg-soft-background">
        <ServiceImage
          alt={service.name}
          categoryId={service.categoryId}
          className="absolute inset-0"
          serviceId={service.id}
        />
        <span className="absolute left-4 top-4 rounded-full border border-border bg-card-background px-2.5 py-1 text-xs font-medium text-secondary-text">
          Active listing
        </span>
      </div>

      <div className="flex flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-secondary-text">
          {category?.name ?? 'Service'}
        </p>
        <h3 className="type-card-title mt-2 transition-colors group-hover:text-primary">
          {service.name}
        </h3>
        <p className="type-body mt-2 line-clamp-2 text-sm">{service.description}</p>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="type-helper">Indicative catalog price</p>
            <p className="text-base font-semibold text-navy">
              {formatPrice(service.basePrice, service.currency)}
            </p>
          </div>
          <span className="shrink-0 text-sm font-semibold text-primary">
            View details
            <span aria-hidden="true"> →</span>
          </span>
        </div>
      </div>
    </Card>
  )
}

export default ServiceCard
