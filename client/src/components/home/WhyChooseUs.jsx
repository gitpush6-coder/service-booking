import MarketplaceIcon from '../common/MarketplaceIcon.jsx'
import PageContainer from '../layout/PageContainer.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'

const principles = [
  {
    icon: 'cleaning',
    title: 'Verified professionals',
    description: 'Provider verification is a planned marketplace feature, not active in this prototype.',
  },
  {
    icon: 'electrical',
    title: 'Easy booking',
    description: 'Customers can choose a provider and submit a booking request for a preferred time.',
  },
  {
    icon: 'plumbing',
    title: 'Transparent pricing',
    description: 'Catalog listings show an indicative price; confirm the final scope before arranging service.',
  },
  {
    icon: 'beauty',
    title: 'Quality service',
    description: 'Clear descriptions and scope help set expectations before a service is arranged.',
  },
  {
    icon: 'appliance',
    title: 'Convenient experience',
    description: 'Explore service categories and details in one responsive interface.',
  },
  {
    icon: 'pest',
    title: 'Reliable support',
    description: 'Support channels will be added when they are available.',
  },
]

function WhyChooseUs() {
  return (
    <SectionContainer className="scroll-mt-6 bg-soft-background" id="about">
      <PageContainer>
        <div className="max-w-2xl">
          <p className="mb-2 text-sm font-semibold text-primary">Designed around clarity</p>
          <h2 className="type-section-title">A thoughtful service marketplace foundation</h2>
          <p className="type-body mt-2">
            These are product principles for the prototype, not claims about live provider verification or support.
          </p>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map((principle) => (
            <article className="rounded-xl border border-border bg-card-background p-5" key={principle.title}>
              <span className="grid size-10 place-items-center rounded-lg bg-soft-background text-primary">
                <MarketplaceIcon name={principle.icon} size={21} />
              </span>
              <h3 className="type-card-title mt-4">{principle.title}</h3>
              <p className="type-body mt-2 text-sm">{principle.description}</p>
            </article>
          ))}
        </div>
      </PageContainer>
    </SectionContainer>
  )
}

export default WhyChooseUs
