import { useLanguage } from '../../../i18n/LanguageProvider'
import ButtonLink from '../../../components/ui/ButtonLink'
import Container from '../../../components/ui/Container'
import { siteConfig } from '../../../config/site'
import { Link } from 'react-router'

export default function HeroSection() {
  const { t } = useLanguage();
  return (
    <section className="visit-hero" aria-labelledby="visit-hero-title">
      <Container className="visit-hero-grid">
        <div className="visit-hero-copy">
          <p className="eyebrow text-brand-orange">{t("Local business improvement & technology")}</p>
          <h1 id="visit-hero-title">{t("Small business improvement ")}<span className="hero-emphasis">{t("in South Yorkshire.")}</span></h1>
          <p className="visit-hero-description">{t("We help small businesses find and fix the processes that waste their time and money. We start by understanding how your business works, then recommend practical improvements. These might involve better processes, automation or technology. We help put the solution into practice.")}</p>
          <div className="visit-hero-actions">
            <ButtonLink to={siteConfig.primaryCta.to}>{t(siteConfig.primaryCta.label)} <span aria-hidden="true">↗</span></ButtonLink>
            <ButtonLink to="/#how-we-work" variant="secondary">{t("How We Work ")}<span aria-hidden="true">↓</span></ButtonLink>
          </div>
          <p className="visit-local"><svg aria-hidden="true" width="17" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>{t(" Starting locally in South Yorkshire")}</p>
          <p className="visit-quick-links"><Link to="/enquiry">{t("Send an enquiry")}</Link><span aria-hidden="true">·</span><Link to="/book-a-call">{t("Book a call")}</Link></p>
        </div>
        <figure className="visit-hero-visual">
          <div className="visit-image-wrap">
            <img src="/demos/construction/planning.jpg" alt={t("A trades professional working through building plans at a table")} width={1800} height={1013} fetchPriority="high" />
            <div className="visit-image-message"><span className="eyebrow">{t("Better starts with understanding")}</span><p>{t("At your workplace.")}<br />{t("Alongside your people.")}</p></div>
          </div>
          <figcaption>{t("Illustrative workplace photography · ")}<a href="/demos/construction/credits.txt">{t("Photo credits")}</a></figcaption>
        </figure>
      </Container>
    </section>
  )
}
