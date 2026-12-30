import { useLanguage } from '../../../i18n/LanguageProvider'
import Container from '../../../components/ui/Container'
import { visitSteps } from '../../../data/home'
import { Link } from 'react-router'

export default function ProcessSection() {
  const { t } = useLanguage();
  return (
    <section id="how-we-work" tabIndex={-1} className="section-space visit-process" aria-labelledby="process-title">
      <Container>
        <div className="visit-section-intro">
          <div><p className="eyebrow text-brand-orange">{t("How we work")}</p><h2 id="process-title" className="section-title mt-3">{t("Visit. Observe. Identify.")}<br /><span className="hero-emphasis">{t("Improve. Measure.")}</span></h2></div>
          <p>{t("To understand your business, we need to see it in action. We work alongside you, from that first visit to putting improvements into practice.")}</p>
        </div>
        <ol className="visit-steps">
          {visitSteps.map((step, index) => <li key={step.title}>
            <span className="visit-step-number" aria-hidden="true">0{index + 1}</span>
            <h3>{t(step.title)}</h3><p>{t(step.body)}</p>
          </li>)}
        </ol>
        <p className="mt-8 max-w-3xl text-sm leading-7 text-brand-muted">{t("Explore our ")}<Link to="/business-assessment" className="font-semibold underline underline-offset-4">{t("business improvement assessment")}</Link>{t(", see how we help with ")}<Link to="/process-improvement" className="font-semibold underline underline-offset-4">{t("business process improvement")}</Link>{t(" or browse ")}<Link to="/automation" className="font-semibold underline underline-offset-4">{t("practical automation examples")}</Link>.</p>
      </Container>
    </section>
  )
}
