import { useLanguage } from '../../../i18n/LanguageProvider'
import { Link } from 'react-router'
import Container from '../../../components/ui/Container'
import { siteConfig } from '../../../config/site'
import ButtonLink from '../../../components/ui/ButtonLink'
import CallLink from '../../../components/ui/CallLink'

export default function FinalCtaSection() {
  const { t } = useLanguage();
  return (
    <section id="request-visit" tabIndex={-1} className="visit-contact section-space" aria-labelledby="request-visit-title">
      <Container className="visit-contact-grid">
        <div><p className="eyebrow text-brand-orange">{t("Start with what gets in the way")}</p><h2 id="request-visit-title" className="section-title mt-4">{t("Request a Free Business Visit")}</h2><p className="visit-contact-description">{t("Tell us which processes waste your time or money. We start by understanding how your business works, then recommend practical improvements.")}</p><p className="visit-contact-terms">{t("Your initial conversation and workplace visit are free, with no obligation. Assessments start from £99 and tailored projects from £199, with the scope and total price agreed before work begins.")}</p></div>
        <div className="visit-contact-card">
          <h3>{t("Start with a conversation.")}</h3>
          <p>{t("Send us your details through our enquiry form, or choose an available time for a free introductory call.")}</p>
          <ButtonLink to={siteConfig.primaryCta.to} className="visit-email-button py-3 text-center leading-snug">{t(siteConfig.primaryCta.label)} <span aria-hidden="true">↗</span></ButtonLink>
          <ButtonLink to="/enquiry" variant="secondary" className="visit-booking-button">{t("Send an enquiry ")}<span aria-hidden="true">↗</span></ButtonLink>
          <CallLink className="visit-booking-button" />
          <p className="visit-contact-small">{t("Enquiries and confirmed calls are saved for us to follow up. We will arrange any workplace visit with you separately.")}</p>
          <a className="visit-email-address" href={siteConfig.emailHref}>{siteConfig.email}</a>
          <p className="visit-contact-small">{t("Please share only what we need for an initial conversation. ")}<Link to="/privacy">{t("Read our privacy policy")}</Link>.</p>
        </div>
      </Container>
    </section>
  )
}
