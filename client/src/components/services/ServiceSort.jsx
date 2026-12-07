import SelectInput from '../common/SelectInput.jsx'

const sortOptions = [
  { value: 'recommended', label: 'Name: A to Z' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

function ServiceSort({ sortBy, onSortChange }) {
  return (
    <SelectInput
      id="service-sort"
      label="Sort by"
      onChange={(event) => onSortChange(event.target.value)}
      value={sortBy}
    >
      {sortOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </SelectInput>
  )
}

export default ServiceSort
