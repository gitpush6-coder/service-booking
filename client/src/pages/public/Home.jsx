import HeroSection from '../../components/home/HeroSection.jsx'
import HomeCTA from '../../components/home/HomeCTA.jsx'
import HowItWorks from '../../components/home/HowItWorks.jsx'
import PopularCategories from '../../components/home/PopularCategories.jsx'
import PopularServices from '../../components/home/PopularServices.jsx'
import WhyChooseUs from '../../components/home/WhyChooseUs.jsx'
import PublicWebsiteLayout from '../../components/layout/PublicWebsiteLayout.jsx'

function Home() {
  return (
    <PublicWebsiteLayout>
      <HeroSection />
      <PopularCategories />
      <PopularServices />
      <HowItWorks />
      <WhyChooseUs />
      <HomeCTA />
    </PublicWebsiteLayout>
  )
}

export default Home
