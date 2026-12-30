import { useLanguage } from '../../../i18n/LanguageProvider'
import ButtonLink from '../../../components/ui/ButtonLink'
import Container from '../../../components/ui/Container'
import PreviewSection from './PreviewSection'

export default function IndustriesSection() {
  const { t } = useLanguage();
  return (
    <section id="industries" tabIndex={-1} className="section-space visit-industries" aria-labelledby="industries-title">
      <Container>
        <div className="visit-section-intro">
          <div><p className="eyebrow text-brand-orange">{t("Any business. Any industry.")}</p><h2 id="industries-title" className="section-title mt-3">{t("Whatever your business,")}<br /><span className="hero-emphasis">{t("let’s make it work better.")}</span></h2></div>
          <p>{t("We work with businesses in any industry, starting locally in South Yorkshire. Explore some everyday improvements we could help with, alongside example websites we have created. We begin with your challenges; a website is one of the practical solutions we can discuss.")}</p>
        </div>
        <PreviewSection context="industries" />
        <div className="visit-local-note"><p><strong>{t("Every industry is welcome.")}</strong>{t(" Whether you run a shop, café, workshop, professional service or something entirely different, tell us what you do and what you would like to improve. Share your location so we can discuss a visit.")}</p><ButtonLink to="/#request-visit" variant="secondary">{t("Let’s talk ")}<span aria-hidden="true">↗</span></ButtonLink></div>
      </Container>
    </section>
  )
}
