import { useLanguage } from '../../i18n/LanguageProvider'
import { useId, type CSSProperties } from 'react'
import { createConcept, palettes, type Business } from './model'

export default function BusinessPreview({ business, brochure = false }: { business: Business; brochure?: boolean }) {
  const { t } = useLanguage();
  const concept = createConcept(business)
  const palette = palettes[business.colour]
  const contactId = useId()
  return <article className={`business-preview style-${business.style} ${brochure ? 'brochure-preview' : ''}`} style={{ '--studio-ink': palette.ink, '--studio-paper': palette.paper, '--studio-accent': palette.accent } as CSSProperties} aria-label={t(brochure ? 'Marketing brochure draft' : 'Website draft')}>
    <div className="business-masthead"><strong>{concept.headline}</strong><span>{t(brochure ? 'Discover our business' : 'Welcome · Our services · Contact')}</span></div>
    <div className="business-hero">
      <div><p className="business-eyebrow">{business.industry}{business.location.trim() && ` · ${business.location.trim()}`}</p><h2>{concept.headline}</h2><p className="business-description">{concept.description}</p>{!brochure && <a href={`#${contactId}`} className="business-contact-button">{t("Get in touch ")}<span aria-hidden="true">↗</span></a>}</div>
      <div className="business-art" aria-hidden="true"><span>{concept.headline.slice(0, 1)}</span><i /><b /></div>
    </div>
    {concept.services.length > 0 && <div className="business-services"><p className="business-eyebrow">{t("What we offer")}</p><ul>{concept.services.map((service, index) => <li key={index}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{service}</li>)}</ul></div>}
    <div className="business-contact" id={contactId}><div><p className="business-eyebrow">{t("Let’s talk")}</p><h3>{t("Get in touch")}</h3></div><p>{business.contact.trim() || t('Your business contact details will go here.')}{business.location.trim() && <><br />{business.location.trim()}</>}</p></div>
    <p className="business-draft">{t("Draft concept · Check details before sharing")}</p>
  </article>
}
