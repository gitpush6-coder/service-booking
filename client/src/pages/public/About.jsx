import { Link } from 'react-router-dom'
import MarketplaceIcon from '../../components/common/MarketplaceIcon.jsx'
import PageContainer from '../../components/layout/PageContainer.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'
import SectionContainer from '../../components/layout/SectionContainer.jsx'

const principles = [
  { icon: 'cleaning', title: 'Clear discovery', description: 'Explore active categories and service listings in one place.' },
  { icon: 'electrical', title: 'Simple requests', description: 'Choose a service and submit a preferred booking time.' },
  { icon: 'plumbing', title: 'Transparent details', description: 'Review listing descriptions and indicative catalog pricing before booking.' },
]

function About() {
  return (
    <PublicWebsiteLayout>
      <section className="overflow-hidden border-b border-border bg-[#FBF7EF]">
        <PageContainer className="grid items-center gap-10 py-14 lg:grid-cols-[1.2fr_0.8fr] lg:py-20">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-primary">About ServiceBook</p>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-navy sm:text-5xl">
              A clearer way to discover local services
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-secondary-text sm:text-lg">
              ServiceBook is a marketplace interface for exploring active service categories, reviewing listings,
              and managing booking requests between customers and providers.
            </p>
            <Link className="ui-button ui-button--primary mt-7" to="/services">
              Explore services
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {principles.map((principle, index) => (
              <article
                className={`rounded-2xl border border-border bg-white p-5 shadow-sm ${index === 2 ? 'col-span-2 sm:col-span-1 sm:translate-y-6' : ''}`}
                key={principle.title}
              >
                <span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-primary">
                  <MarketplaceIcon name={principle.icon} size={22} />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-navy">{principle.title}</h2>
                <p className="mt-2 text-sm leading-6 text-secondary-text">{principle.description}</p>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>

      <SectionContainer>
        <PageContainer>
          <div className="grid gap-8 lg:grid-cols-2">
            <article className="rounded-2xl border border-border bg-white p-6 sm:p-8">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-primary">Our purpose</p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-navy">Make service discovery approachable</h2>
              <p className="mt-4 leading-7 text-secondary-text">
                Bring categories, catalog listings, and booking workflows together in a consistent,
                responsive experience.
              </p>
            </article>
            <article className="rounded-2xl border border-border bg-white p-6 sm:p-8">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-primary">How we work</p>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-navy">Keep information easy to understand</h2>
              <p className="mt-4 leading-7 text-secondary-text">
                The interface presents the existing marketplace data without adding unsupported
                claims, ratings, or verification promises.
              </p>
            </article>
          </div>
        </PageContainer>
      </SectionContainer>
    </PublicWebsiteLayout>
  )
}

export default About
