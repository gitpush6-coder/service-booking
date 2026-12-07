import { Link } from 'react-router-dom'
import Card from '../common/Card.jsx'
import ServiceImage from '../services/ServiceImage.jsx'

function CategoryCard({ category }) {
  return (
    <Card
      as={Link}
      className="group h-full overflow-hidden rounded-2xl p-0 text-left transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg"
      to={`/services?category=${encodeURIComponent(category.id)}`}
      variant="category"
    >
      <ServiceImage
        alt=""
        categoryId={category.id}
        className="aspect-[16/10] w-full"
      />
      <div className="p-4">
        <h3 className="type-card-title transition-colors group-hover:text-primary">{category.name}</h3>
        <p className="type-helper mt-1 text-left">{category.description}</p>
      </div>
    </Card>
  )
}

export default CategoryCard
