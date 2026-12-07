import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../common/Button.jsx'
import TextInput from '../common/TextInput.jsx'

function ServiceSearch({
  initialQuery = '',
  initialLocation = '',
  locationEnabled = false,
  idPrefix = 'service-search',
  onSearch,
  className = '',
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(initialQuery)
  const [location, setLocation] = useState(initialLocation)

  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    setLocation(initialLocation)
  }, [initialLocation])

  function handleSubmit(event) {
    event.preventDefault()
    const search = { query: query.trim(), location: location.trim() }

    if (onSearch) {
      onSearch(search)
      return
    }

    const params = new URLSearchParams()
    if (search.query) params.set('q', search.query)
    if (search.location) params.set('location', search.location)
    navigate(`/services${params.size ? `?${params.toString()}` : ''}`)
  }

  return (
    <form
      aria-label="Search services"
      className={`grid min-w-0 grid-cols-1 gap-3 ${locationEnabled ? 'sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]' : 'sm:grid-cols-[minmax(0,1fr)_auto]'} ${className}`.trim()}
      onSubmit={handleSubmit}
      role="search"
    >
      <TextInput
        autoComplete="off"
        id={`${idPrefix}-keyword`}
        label="What service do you need?"
        name="q"
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Try home cleaning"
        type="search"
        value={query}
      />
      {locationEnabled && (
        <TextInput
          autoComplete="off"
          id={`${idPrefix}-location`}
          label="Location (optional)"
          name="location"
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Enter a location"
          value={location}
        />
      )}
      <Button className="self-end" type="submit">
        Search services
      </Button>
    </form>
  )
}

export default ServiceSearch
