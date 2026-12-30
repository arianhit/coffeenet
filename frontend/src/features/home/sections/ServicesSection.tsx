import Container from '../../../components/ui/Container'
import { services } from '../../../data/home'

export default function ServicesSection() {
  return (
    <section id="solutions" tabIndex={-1} className="visit-solutions section-space bg-brand-navy text-white" aria-labelledby="solutions-title">
      <Container>
        <p className="eyebrow text-brand-orange-light">Practical help, shaped around your business</p>
        <h2 id="solutions-title" className="section-title mt-3 max-w-3xl">The right improvement starts with the right understanding.</h2>
        <p className="mt-5 max-w-2xl leading-7 text-white/75">Sometimes it is a simpler process. Sometimes it is a better tool. We start with what your business needs, then work out how to help.</p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <article
              key={service.title}
              className="rounded-2xl border border-white/15 bg-white/[0.045] p-6"
            >
              <p className="text-sm font-black text-brand-orange-light">{service.number}</p>
              <h3 className="mt-8 text-xl font-bold tracking-[-0.03em]">{service.title}</h3>
              <p className="mt-4 text-sm leading-7 text-white/75">{service.body}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

