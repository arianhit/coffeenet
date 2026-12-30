import { useLanguage } from '../i18n/LanguageProvider'
import { Link } from 'react-router'
import Container from '../components/ui/Container'
import { PageCta, PageIntro } from '../components/ui/PageSections'
import BusinessOffers from '../features/pricing/BusinessOffers'


export default function PricingPage() {
  const { t } = useLanguage();
  return <>
    <PageIntro eyebrow={t("Introductory offers for local businesses")} title={t("Find what could work better.")} emphasis={t("Then make it happen.")}>{t("We help small businesses find and fix the processes that waste their time and money. Start with a free visit, then explore our introductory prices for a practical assessment or tailored improvement project.")}</PageIntro>
    <section className="pb-16 sm:pb-24" aria-labelledby="support-options"><Container>
      <h2 id="support-options" className="sr-only">{t("How our work is priced")}</h2>
      <BusinessOffers />
    </Container></section>
    <section className="border-y border-brand-navy/10 bg-white py-16 sm:py-20"><Container className="grid gap-8 lg:grid-cols-2">
      <div><p className="eyebrow text-brand-orange">{t("Clarity before commitment")}</p><h2 className="mt-4 text-3xl font-semibold tracking-tight">{t("You choose what happens next.")}</h2><p className="mt-5 leading-7 text-brand-muted">{t("We explain the opportunities we see, agree priorities with you and put the proposed work and costs in writing. You can decide whether to go ahead. We review the outcome against the goals we agree, without promising a particular saving or result.")}</p></div>
      <div className="rounded-3xl bg-brand-soft p-7 sm:p-9"><h2 className="text-2xl font-semibold tracking-tight">{t("Already know you need a website?")}</h2><p className="mt-4 leading-7 text-brand-muted">{t("Websites are one of the solutions we can help with. You can explore our example websites or use the website enquiry form for an indicative build estimate. The final scope and quote are agreed separately.")}</p><div className="mt-5 flex flex-wrap gap-4"><Link className="font-semibold underline underline-offset-4" to="/work">{t("Explore example websites ↗")}</Link><Link className="font-semibold underline underline-offset-4" to="/enquiry?type=website">{t("Enquire about a website ↗")}</Link></div></div>
    </Container></section>
    <section className="pt-16 sm:pt-20"><Container className="max-w-3xl!">{[
      ['Where do you visit?', 'We start locally in South Yorkshire, including Sheffield and Rotherham, and welcome enquiries from any industry. Share your town or postcode so we can discuss arrangements. If you are further away, get in touch and we can discuss what is practical.'],
      ['Do I need a website or new software?', 'No. We look at how work happens first. A clearer process or better use of an existing tool may be the right next step. Technology is an option when it addresses a practical need.'],
      ['Is requesting a visit a confirmed booking?', 'No. We will contact you to discuss your request and arrange a suitable time. If you would prefer to speak first, you can book an available free introductory call.'],
    ].map(([question, answer]) => <details key={question} className="faq-item"><summary>{t(question)}<span aria-hidden="true">+</span></summary><p>{t(answer)}</p></details>)}</Container></section>
    <PageCta />
  </>
}
