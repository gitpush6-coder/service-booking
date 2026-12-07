import PageContainer from '../layout/PageContainer.jsx'
import SectionContainer from '../layout/SectionContainer.jsx'

const steps = [
  {
    number: '01',
    title: 'Choose a service',
    description: 'Explore active categories and compare service details.',
  },
  {
    number: '02',
    title: 'Select a professional',
    description: 'Review the information available before choosing what fits.',
  },
  {
    number: '03',
    title: 'Book your service',
    description: 'Choose an appointment time and submit your booking request.',
  },
]

function HowItWorks() {
  return (
    <SectionContainer>
      <PageContainer>
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-2 text-sm font-semibold text-primary">A simple path</p>
          <h2 className="type-section-title">How it works</h2>
          <p className="type-body mt-2">
            Find a service, choose a provider, and submit a booking request.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <article className="relative rounded-2xl border border-border bg-card-background p-5 shadow-sm sm:p-6" key={step.number}>
              <span className="grid size-11 place-items-center rounded-full bg-amber-50 text-sm font-bold text-primary">
                {step.number}
              </span>
              <h3 className="type-card-title mt-4">{step.title}</h3>
              <p className="type-body mt-2">{step.description}</p>
            </article>
          ))}
        </div>
      </PageContainer>
    </SectionContainer>
  )
}

export default HowItWorks
