import Container from '../../../components/ui/Container'
import { automationSteps } from '../../../data/home'

export default function AutomationSection() {
  return (
    <section className="section-space bg-brand-surface">
      <Container>
        <div className="grid gap-8 rounded-[2rem] border border-brand-navy/10 bg-white p-6 shadow-sm sm:p-9 lg:grid-cols-[0.82fr_1.18fr] lg:p-12">
          <div>
            <p className="eyebrow text-brand-orange">Automation example</p>
            <h2 className="section-title mt-3 text-brand-navy">Turn one enquiry into an organised workflow.</h2>
            <p className="mt-4 leading-7 text-brand-muted">
              Coffeenet can connect the website to the routine actions that usually cost you time.
            </p>
          </div>

          <div className="grid gap-3">
            {automationSteps.map((item, index) => (
              <div key={item} className="flex items-center gap-4 rounded-2xl bg-brand-soft p-4 ring-1 ring-brand-navy/5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-navy text-xs font-black text-white">
                  {index + 1}
                </span>
                <span className="font-bold text-brand-navy">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}
