import { useLanguage } from '../i18n/LanguageProvider'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { showcases } from '../data/showcases'
import Container from '../components/ui/Container'
import { siteConfig } from '../config/site'
import CallLink from '../components/ui/CallLink'

export default function BusinessTypePage() {
  const { t } = useLanguage();
  const [type, setType] = useState('')
  const navigate = useNavigate()
  const selected = showcases.find(item => item.design === type) || showcases[1]
  function submit(event: FormEvent) { event.preventDefault(); if (type) { if (selected.design === 'painting' || selected.route.startsWith('https://')) window.location.assign(selected.route); else navigate(selected.route) } }
  return <section className="business-picker"><Container>
    <div className="picker-copy"><p className="eyebrow text-brand-orange">{t("See what your website could be")}</p><h1>{t("Less imagining.")}<br /><em>{t("A proper look around.")}</em></h1><p>{t("A website is one of the practical solutions we can help with. Explore live websites and interactive demos for inspiration. We work with any business, in any industry.")}</p>
      <form onSubmit={submit}><label htmlFor="business-type">{t("What type of business do you have?")}</label><select id="business-type" required value={type} onChange={event => setType(event.target.value)}><option value="">{t("Choose your business type")}</option><option value="painting">{t("Painting & decorating — MT decoration")}</option><option value="construction">{t("Construction & building contractor")}</option><option value="renovation">{t("Home renovation & extensions")}</option><option value="restaurant">{t("Restaurant & takeaway")}</option><option value="barber">{t("Barber shop & grooming")}</option><option value="garage">{t("Garage & vehicle servicing")}</option><option value="salon">{t("Beauty salon & treatments")}</option><option value="coffee">{t("Coffee shop & café")}</option></select><button className="studio-primary" type="submit">{t("Explore my website preview ")}<span aria-hidden="true">↗</span></button></form><p className="picker-note">{t("No sign-up. No details to fill in. Choose your industry and have a look around.")}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><Link className="preview-enquiry w-full" to={type ? `/enquiry?design=${selected.design}` : '/enquiry?type=website'}>{t("Get a free quote ↗")}</Link><CallLink className="w-full" /></div><p className="mt-3 text-xs leading-6 text-brand-muted">{t("Your industry is not listed? These examples are only a starting point. Tell us about your business and we can discuss a website that fits. Or ")}<Link to="/website-studio/custom" className="font-semibold underline underline-offset-4">{t("try your own draft website and brochure")}</Link>.</p><p className="mt-4 text-sm leading-6 text-brand-muted">{t("Looking for help with the way your business runs? ")}<Link to={siteConfig.primaryCta.to} className="font-semibold underline underline-offset-4">{t(siteConfig.primaryCta.label)}</Link>.</p>
    </div>
    <div className="picker-photo"><img src={selected.image} alt={t(selected.alt)} /><div><span>{t(selected.type.toUpperCase())}{t(" COLLECTION")}</span><strong>{t("Built to make")}<br />{t("a first impression.")}</strong><p>{t("A complete website. Ready to walk through.")}</p></div></div>
  </Container></section>
}

