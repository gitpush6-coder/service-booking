import Alert from '../common/Alert.jsx'
import Button from '../common/Button.jsx'
import EmptyState from '../common/EmptyState.jsx'
import Skeleton from '../common/Skeleton.jsx'

function CatalogState({
  status,
  error,
  onRetry,
  empty = false,
  emptyTitle = 'Nothing to show yet',
  emptyDescription = 'There are no active catalog items to display.',
  emptyContent,
  loadingLabel = 'Loading catalog',
  loadingContent,
  children,
}) {
  if (status === 'loading') {
    return loadingContent ?? (
      <div aria-label={loadingLabel} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <span className="sr-only">{loadingLabel}</span>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <Alert className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between" role="alert" variant="error">
        <p>{error || 'We could not load the catalog. Please try again.'}</p>
        {onRetry && <Button onClick={onRetry} variant="outline">Try again</Button>}
      </Alert>
    )
  }

  if (empty) {
    return emptyContent ?? <EmptyState description={emptyDescription} title={emptyTitle} />
  }

  return children
}

export default CatalogState
