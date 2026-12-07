import { Link } from 'react-router-dom'
import PageContainer from '../layout/PageContainer.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'

function HomeCTA() {
  return (
    <SectionContainer>
      <PageContainer>
        <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-navy px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10 sm:py-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Ready to Get Things Done?
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/90 sm:text-base">
              Explore active services and find the right option for your needs.
            </p>
          </div>
          <Link
            className="ui-button shrink-0 border border-white/40 bg-white text-navy hover:bg-soft-background"
            to="/services"
          >
            Explore services
          </Link>
        </div>
      </PageContainer>
    </SectionContainer>
  )
}

export default HomeCTA
