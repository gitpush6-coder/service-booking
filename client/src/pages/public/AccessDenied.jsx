import { Link } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'
import { getDashboardPath } from '../../constants/roles.js'
import { useAuth } from '../../context/AuthContext.jsx'

function AccessDenied({
  message = 'This area is reserved for a different account role.',
  onRetry,
  retryLabel = 'Try again',
}) {
  const { role } = useAuth()
  const dashboardPath = getDashboardPath(role)

  return (
    <PublicWebsiteLayout>
      <SectionContainer className="bg-soft-background">
        <PageContainer className="max-w-2xl">
          <Card>
            <h1 className="type-page-title">You do not have access to this page</h1>
            <p className="type-body mt-3">{message}</p>
            {onRetry && (
              <Button className="mt-6" onClick={onRetry} variant="outline">
                {retryLabel}
              </Button>
            )}
            <Link
              className={`ui-button ui-button--primary ${onRetry ? 'mt-3' : 'mt-6'}`}
              to={dashboardPath ?? '/'}
            >
              {dashboardPath ? 'Go to your dashboard' : 'Return to the marketplace'}
            </Link>
          </Card>
        </PageContainer>
      </SectionContainer>
    </PublicWebsiteLayout>
  )
}

export default AccessDenied
