import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import SelectInput from '../common/SelectInput.jsx'
import { useCatalog } from '../../context/CatalogContext.jsx'

function ServiceFilters({ selectedCategory, onCategoryChange }) {
  const { categories, categoryStatus, categoryError, refreshCategories } = useCatalog()

  return (
    <div>
      <SelectInput
        disabled={categoryStatus !== 'ready'}
        id="service-category-filter"
        label="Category"
        onChange={(event) => onCategoryChange(event.target.value)}
        value={selectedCategory}
      >
        <option value="">
          {categoryStatus === 'loading' ? 'Loading categories…' : 'All categories'}
        </option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </SelectInput>
      {categoryStatus === 'error' && (
        <Alert className="mt-2" role="alert" variant="error">
          <p>{categoryError || 'We could not load categories. Please try again.'}</p>
          <Button className="mt-2" onClick={refreshCategories} size="small" variant="outline">
            Retry categories
          </Button>
        </Alert>
      )}
    </div>
  )
}

export default ServiceFilters
