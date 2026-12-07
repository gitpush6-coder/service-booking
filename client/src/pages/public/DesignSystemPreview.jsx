import Alert from '../../components/common/Alert.jsx'
import Badge from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import Divider from '../../components/common/Divider.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import IconButton from '../../components/common/IconButton.jsx'
import SelectInput from '../../components/common/SelectInput.jsx'
import Skeleton from '../../components/common/Skeleton.jsx'
import TextareaInput from '../../components/common/TextareaInput.jsx'
import TextInput from '../../components/common/TextInput.jsx'
import AppContainer from '../../components/layout/AppContainer.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PageHeading from '../../components/layout/PageHeading.jsx'
import PublicFooter from '../../components/layout/PublicFooter.jsx'
import PublicHeader from '../../components/layout/PublicHeader.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'

const palette = [
  ['Primary', 'primary', '#2563EB'],
  ['Primary hover', 'primary-hover', '#1D4ED8'],
  ['Dark navy', 'navy', '#172B4D'],
  ['Secondary text', 'secondary-text', '#64748B'],
  ['Main background', 'main-background', '#FFFFFF'],
  ['Soft background', 'soft-background', '#F5F7FA'],
  ['Border', 'border', '#E2E8F0'],
  ['Orange accent', 'accent', '#F59E0B'],
  ['Success', 'success', '#16A34A'],
  ['Warning', 'warning', '#D97706'],
  ['Error', 'error', '#DC2626'],
]

const headerNavigation = [
  { label: 'Preview', to: '/design-system' },
  { label: 'Project home', to: '/' },
]

function DesignSystemPreview() {
  return (
    <AppContainer className="bg-main-background">
      <PublicHeader navigation={headerNavigation} />

      <main>
        <SectionContainer className="pb-8 sm:pb-10">
          <PageHeading
            description="A practical, accessible foundation for the marketplace interface. Components shown here are reusable building blocks, not product features."
            eyebrow="Phase 2 · Design foundation"
            title="Light design system"
          />
        </SectionContainer>

        <SectionContainer className="bg-soft-background">
          <PageContainer>
            <SectionTitle
              description="Approved brand, neutral, and status colors."
              title="Color tokens"
            />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {palette.map(([label, token, hex]) => (
                <div className="overflow-hidden rounded-lg border border-border bg-card-background" key={token}>
                  <div
                    aria-label={`${label} swatch`}
                    className="h-14 border-b border-border"
                    style={{ backgroundColor: `var(--${token})` }}
                  />
                  <div className="p-3">
                    <p className="type-label">{label}</p>
                    <p className="type-helper mt-1">{hex}</p>
                  </div>
                </div>
              ))}
            </div>
          </PageContainer>
        </SectionContainer>

        <SectionContainer>
          <PageContainer>
            <SectionTitle
              description="A compact hierarchy with readable line lengths and consistent weights."
              title="Typography"
            />
            <div className="mt-6 grid gap-6 rounded-xl border border-border bg-card-background p-5 sm:p-7">
              <div>
                <p className="type-helper mb-2">Main heading · 28–36px · semibold</p>
                <h2 className="type-page-title">A clear page heading</h2>
              </div>
              <Divider />
              <div>
                <p className="type-helper mb-2">Section heading · 20px · semibold</p>
                <h3 className="type-section-title">Organized content section</h3>
              </div>
              <div>
                <p className="type-helper mb-2">Card title · 16px · semibold</p>
                <h4 className="type-card-title">A concise card title</h4>
              </div>
              <div>
                <p className="type-helper mb-2">Body · 15px · regular</p>
                <p className="type-body max-w-2xl">
                  Supporting text is comfortable to scan and uses the secondary text token for clear hierarchy.
                </p>
              </div>
              <div className="flex flex-wrap gap-8">
                <div>
                  <p className="type-helper mb-2">Label · 14px · medium</p>
                  <p className="type-label">Form and navigation label</p>
                </div>
                <div>
                  <p className="type-helper mb-2">Helper · 13px · regular</p>
                  <p className="type-helper">Additional guidance or context.</p>
                </div>
              </div>
            </div>
          </PageContainer>
        </SectionContainer>

        <SectionContainer className="bg-soft-background">
          <PageContainer>
            <SectionTitle
              description="Consistent sizing, contrast, focus visibility, and disabled behavior."
              title="Buttons"
            />
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card-background p-5 sm:p-7">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button disabled>Disabled</Button>
              <Button size="small" variant="outline">Small</Button>
              <IconButton label="Search">
                <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 20 20" width="18">
                  <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5" />
                  <path d="m13 13 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
                </svg>
              </IconButton>
            </div>
          </PageContainer>
        </SectionContainer>

        <SectionContainer>
          <PageContainer>
            <SectionTitle
              description="Inputs include visible labels and support helper, required, and error states."
              title="Form elements"
            />
            <div className="mt-6 grid gap-5 rounded-xl border border-border bg-card-background p-5 sm:grid-cols-2 sm:p-7">
              <TextInput id="preview-text" label="Text input" placeholder="Enter text" />
              <TextInput id="preview-email" label="Email" type="email" placeholder="name@example.com" />
              <TextInput id="preview-password" label="Password" type="password" placeholder="Enter password" />
              <TextInput
                helperText="A short hint can clarify what is expected."
                id="preview-search"
                label="Search"
                placeholder="Search"
                type="search"
              />
              <SelectInput id="preview-select" label="Select">
                <option value="">Choose an option</option>
                <option value="first">First option</option>
                <option value="second">Second option</option>
              </SelectInput>
              <TextInput
                error="This field requires attention."
                id="preview-error"
                label="Error state"
                placeholder="Enter text"
              />
              <div className="sm:col-span-2">
                <TextareaInput
                  helperText="Keep descriptions clear and concise."
                  id="preview-message"
                  label="Textarea"
                  placeholder="Write a short message"
                  rows={3}
                />
              </div>
            </div>
          </PageContainer>
        </SectionContainer>

        <SectionContainer className="bg-soft-background">
          <PageContainer>
            <SectionTitle
              description="Shared card surfaces for different content contexts."
              title="Cards"
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="type-card-title">Standard card</p>
                <p className="type-helper mt-2">A simple bordered content surface.</p>
              </Card>
              <Card variant="service">
                <p className="type-card-title">Service card</p>
                <p className="type-helper mt-2">A reusable listing-card foundation.</p>
              </Card>
              <Card variant="category">
                <p className="type-card-title">Category card</p>
                <p className="type-helper mt-2">A centered category surface.</p>
              </Card>
              <Card variant="summary">
                <p className="type-card-title">Summary card</p>
                <p className="type-helper mt-2">A subtle neutral summary surface.</p>
              </Card>
            </div>
          </PageContainer>
        </SectionContainer>

        <SectionContainer>
          <PageContainer>
            <SectionTitle
              description="Status colors remain limited to the approved palette."
              title="Badges and feedback"
            />
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <Card>
                <p className="type-label">Status badges</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge status="active" />
                  <Badge status="inactive" />
                  <Badge status="pending" />
                  <Badge status="completed" />
                  <Badge status="cancelled" />
                </div>
                <Divider className="my-5" />
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-3 w-3/5" />
                  </div>
                </div>
              </Card>
              <div className="grid gap-3">
                <Alert variant="success">Success feedback foundation.</Alert>
                <Alert variant="warning">Warning feedback foundation.</Alert>
                <Alert role="alert" variant="error">Error feedback foundation.</Alert>
              </div>
            </div>
            <div className="mt-4">
              <EmptyState
                description="Use this neutral state when a section has no content to display."
                title="Empty state foundation"
              />
            </div>
          </PageContainer>
        </SectionContainer>
      </main>

      <PublicFooter
        contactContent={<p>Contact information placeholder.</p>}
        description="A reusable footer foundation. Add approved project details when available."
        navigationGroups={[
          {
            title: 'Navigation',
            links: [
              { label: 'Preview', to: '/design-system' },
              { label: 'Project home', to: '/' },
            ],
          },
        ]}
      />
    </AppContainer>
  )
}

function SectionTitle({ title, description }) {
  return (
    <div className="max-w-2xl">
      <h2 className="type-section-title">{title}</h2>
      <p className="type-body mt-1">{description}</p>
    </div>
  )
}

export default DesignSystemPreview
