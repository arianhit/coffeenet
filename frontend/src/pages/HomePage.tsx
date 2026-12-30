import FaqSection from '../features/home/sections/FaqSection'
import FinalCtaSection from '../features/home/sections/FinalCtaSection'
import HeroSection from '../features/home/sections/HeroSection'
import ProblemsSection from '../features/home/sections/ProblemsSection'
import ProcessSection from '../features/home/sections/ProcessSection'
import IndustriesSection from '../features/home/sections/IndustriesSection'
import PricingSection from '../features/home/sections/PricingSection'
import '../styles/business-home.css'

export default function HomePage() {
  return (
    <div className="business-home">
      <HeroSection />
      <ProblemsSection />
      <ProcessSection />
      <PricingSection />
      <IndustriesSection />
      <FaqSection />
      <FinalCtaSection />
    </div>
  )
}

