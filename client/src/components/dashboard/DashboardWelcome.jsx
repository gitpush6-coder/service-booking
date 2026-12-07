import { useLocation } from 'react-router-dom'
import Alert from '../common/Alert.jsx'
import Badge from '../common/Badge.jsx'
import Card from '../common/Card.jsx'
import PageContainer from '../layout/PageContainer.jsx'
import PageHeading from '../layout/PageHeading.jsx'
import PublicWebsiteLayout from '../layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'
import { USER_ROLES } from '../../constants/roles.js'
import { useAuth } from '../../context/AuthContext.jsx'

const roleLabels = {
  [USER_ROLES.CUSTOMER]: 'Customer',
  [USER_ROLES.PROVIDER]: 'Service Provider',
  [USER_ROLES.ADMIN]: 'Administrator',
}

function DashboardWelcome({ role }) {
  const { currentUser, userProfile } = useAuth()
  const location = useLocation()
  const name = currentUser?.displayName || userProfile?.fullName || 'there'
  const label = roleLabels[role] ?? 'Marketplace user'
  const accountCreated = location.state?.accountCreated === true

  return (
    <PublicWebsiteLayout>
      <SectionContainer className="bg-soft-background">
        <PageContainer>
          <PageHeading
            eyebrow={`${label} dashboard`}
            title={`Welcome, ${name}`}
            description="Your account is ready. This dashboard is a starting point; additional features will be added in a later phase."
          />
          <div className="mt-8 max-w-xl">
            {accountCreated && (
              <Alert className="mb-5" variant="success">
                Your account has been created successfully.
              </Alert>
            )}
            <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="type-card-title">Account type</h2>
                <p className="type-helper mt-1">Signed in as {userProfile?.email}</p>
              </div>
              <Badge variant="active">{label}</Badge>
            </Card>
          </div>
        </PageContainer>
      </SectionContainer>
    </PublicWebsiteLayout>
  )
}

export default DashboardWelcome
