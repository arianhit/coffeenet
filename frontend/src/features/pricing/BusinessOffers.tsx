import { useLanguage } from '../../i18n/LanguageProvider'
import ButtonLink from '../../components/ui/ButtonLink'
import { Link } from 'react-router'
import { businessOffers, monthlySupportOffer } from '../../data/businessOffers'

function FuturePrice({ price, monthly = false }: { price: string; monthly?: boolean }) {
  const { t } = useLanguage();
  return <p data-nosnippet="" className="mb-3 text-sm leading-6 text-brand-muted"><span className="block">{t(monthly ? 'Planned standard monthly rate' : 'Planned standard starting price')}</span><del className="mt-1 inline-block text-xl font-semibold decoration-2">{t(price)}{t(monthly ? '/month' : '')}</del></p>
}

export default function BusinessOffers() {
  const { t } = useLanguage();
  return <>
      <div className="grid gap-6 lg:grid-cols-3">{businessOffers.map((stage, index) => <article key={stage.title} className="flex flex-col rounded-3xl border border-brand-navy/10 bg-white p-7 sm:p-8">
        <p className="eyebrow text-brand-orange">{t(stage.label)}</p><h3 className="mt-5 text-2xl font-semibold tracking-tight">{t(stage.title)}</h3><div className="mt-7"><p className={`mb-3 inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${index === 0 ? 'bg-brand-soft text-brand-navy' : 'bg-brand-orange-soft text-brand-orange-dark'}`}>{t(index === 0 ? 'Free initial visit' : 'Introductory offer')}</p>{stage.plannedStandardPrice && <FuturePrice price={stage.plannedStandardPrice} />}<p className={`text-4xl font-semibold tracking-tight ${index === 0 ? '' : 'text-brand-orange-dark'}`}>{t(stage.price)}</p><p className="mt-2 text-sm font-semibold text-brand-muted">{t(stage.format)}</p></div><p className="mt-5 leading-7 text-brand-muted">{t(stage.copy)}</p><p className="mb-7 mt-5 border-t border-brand-navy/10 pt-5 text-sm leading-7 text-brand-muted">{t(stage.detail)}</p><ButtonLink to={stage.to} variant={index === 0 ? 'primary' : 'secondary'} className="mt-auto w-full py-3 text-center leading-snug">{t(stage.cta)} <span aria-hidden="true" className="ml-2">↗</span></ButtonLink>
        {index > 0 && <Link to={index === 1 ? '/business-assessment' : '/process-improvement'} className="mt-5 text-center text-sm font-semibold underline underline-offset-4">{t(index === 1 ? 'What an assessment includes' : 'How improvement projects work')} ↗</Link>}
      </article>)}</div>
      <aside aria-label={t("Optional monthly support")} className="mt-7 rounded-2xl bg-brand-soft p-6 sm:p-8"><h2 className="text-xl font-semibold tracking-tight">{t("Optional monthly support from ")}{t(monthlySupportOffer.price)}</h2><div className="mt-4"><FuturePrice price={`From ${monthlySupportOffer.plannedStandardPrice}`} monthly /></div><p className="mt-1 inline-flex rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-orange-dark">{t("Introductory monthly rate")}</p><p className="mt-3 max-w-3xl text-sm leading-7 text-brand-muted">{t("If you would like help after the improvement is in place, we can agree ongoing support. The tasks, frequency and monthly price depend on what you need. We confirm your rate and terms before you sign up. You can choose an assessment or project without monthly support.")}</p></aside>
      <p className="mt-5 text-sm leading-7 text-brand-muted">{t("Crossed-out figures show our planned standard starting prices after the introductory offer. We confirm the scope, total price and any separate software, hosting or other service costs before you commit.")}</p>
  </>
}
