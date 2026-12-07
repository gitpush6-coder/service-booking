import Card from '../common/Card.jsx'
import PublicWebsiteLayout from '../layout/PublicWebsiteLayout.jsx'

function AuthPageLayout({ title, description, children, footer }) {
  return (
    <PublicWebsiteLayout>
      <section className="bg-soft-background py-10 sm:py-14">
        <div className="page-container max-w-2xl">
          <Card className="mx-auto max-w-xl p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="type-page-title">{title}</h1>
              <p className="type-body mt-3">{description}</p>
            </div>
            {children}
            {footer && <div className="mt-6 border-t border-border pt-5">{footer}</div>}
          </Card>
        </div>
      </section>
    </PublicWebsiteLayout>
  )
}

export default AuthPageLayout
