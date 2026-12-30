import { useLanguage } from '../../../i18n/LanguageProvider'
import { Link } from 'react-router'
import Container from '../../../components/ui/Container'
import BusinessOffers from '../../pricing/BusinessOffers'

export default function PricingSection() {
  const { t } = useLanguage();
  return <section id="pricing" tabIndex={-1} className="section-space border-y border-brand-navy/10 bg-white" aria-labelledby="home-pricing-title"><Container>
    <div className="mb-9 max-w-3xl"><p className="eyebrow text-brand-orange">{t("Introductory offers for local businesses")}</p><h2 id="home-pricing-title" className="section-title mt-4">{t("Start with understanding.")}<br /><span className="hero-emphasis">{t("Choose the help you need.")}</span></h2><p className="mt-5 leading-7 text-brand-muted">{t("Your initial conversation and business visit are free. Take the next step with our introductory assessment and project prices, with the scope and total cost agreed before paid work begins.")}</p></div>
    <BusinessOffers />
    <Link to="/pricing" className="mt-6 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t("Explore pricing and what happens next ↗")}</Link>
  </Container></section>
}
