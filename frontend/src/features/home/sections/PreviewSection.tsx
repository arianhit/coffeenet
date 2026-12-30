import { useLanguage } from '../../../i18n/LanguageProvider'
import { Link } from 'react-router'
import CallLink from '../../../components/ui/CallLink'
import Container from '../../../components/ui/Container'

import { showcases as previews } from '../../../data/showcases'

export default function PreviewSection({ context = 'work' }: { context?: 'work' | 'industries' }) {
  const { t } = useLanguage();
  const isIndustries = context === 'industries'
  const cards = (
    <>
      <div className={`grid gap-7 md:grid-cols-2 ${isIndustries ? 'xl:grid-cols-3' : ''}`}>
        {previews.map(preview => (
          <article key={preview.design} className={`overflow-hidden rounded-2xl border border-brand-navy/10 bg-white ${isIndustries ? 'industry-example-card' : ''}`}>
            <Link to={preview.route} reloadDocument={preview.design === 'painting'} className="block"><img className="aspect-[16/10] w-full object-cover transition duration-300 hover:brightness-110" src={preview.image} alt={t(preview.alt)} loading="lazy" /></Link>
            <div className={`p-6 sm:p-8 ${isIndustries ? 'industry-example-body' : ''}`}>
              <p className={`eyebrow ${isIndustries ? 'text-brand-orange' : 'text-brand-muted'}`}>{t(isIndustries ? 'Where we can help' : preview.type)}</p>
              <h3 className="mt-3 text-3xl font-semibold tracking-tight">{t(isIndustries ? preview.type : preview.name)}</h3>
              {isIndustries ? <>
                <ul className="industry-example-opportunities">{preview.opportunities.map(opportunity => <li key={opportunity}><span aria-hidden="true">—</span>{t(opportunity)}</li>)}</ul>
                <div className="industry-example-demo"><p className="eyebrow text-brand-muted">{t(preview.design === 'painting' ? 'Working business application' : 'Example website')}</p><p className="mt-2 font-semibold">{t(preview.name)}</p></div>
              </> : <p className="mt-4 text-sm leading-7 text-brand-muted">{t(preview.copy)}</p>}
              <div className={`flex flex-wrap gap-3 ${isIndustries ? 'industry-example-actions' : 'mt-6'}`}>
                <Link className="studio-primary" to={preview.route} reloadDocument={preview.design === 'painting'}>{t(preview.design === 'painting' ? 'Explore business application ↗' : 'Explore example website ↗')}</Link>
                <Link className="preview-enquiry" to={preview.design === 'painting' ? '/painting/quote' : `/enquiry?design=${preview.design}`} reloadDocument={preview.design === 'painting'}>{t(preview.design === 'painting' ? 'Request a painting quote' : isIndustries ? 'Enquire about this website' : 'Get a free quote')}</Link>
                {!isIndustries && <CallLink />}
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-5 text-xs leading-6 text-brand-muted">{t("The five demo websites use illustrative content and simulated bookings. Anglo Saxon accepts real orders. MT decoration is a working business application: submitted quote requests and photographs are saved privately, and its owner manages jobs and progress. Portfolio photographs remain illustrative until replaced with approved business work.")}</p>
    </>
  )

  if (isIndustries) return <div className="visit-industries-examples" id="website-previews">{cards}</div>

  return (
    <section className="section-space" id="website-previews" aria-labelledby="website-previews-title">
      <Container>
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow text-brand-orange">{t("Try it before you picture it")}</p>
            <h2 id="website-previews-title" className="mt-4 section-title">{t("A proper website.")}<br /><span className="hero-emphasis">{t("Ready to look around.")}</span></h2>
          </div>
          <Link className="home-secondary" to="/enquiry?type=website">{t("Have something else in mind? Get a free quote ↗")}</Link>
        </div>
        {cards}
      </Container>
    </section>
  )
}


