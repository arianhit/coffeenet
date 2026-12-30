import ButtonLink from '../../../components/ui/ButtonLink'
import Container from '../../../components/ui/Container'
import CallLink from '../../../components/ui/CallLink'

export default function ConfidenceSection() {
  const reviewAvailable = true
  return (
    <section className="confidence-section section-space">
      <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="eyebrow text-brand-orange">Big ideas. A straightforward start.</p>
          <h2 className="section-title mt-4">A website you’re proud of.<br /><span className="hero-emphasis">A team you can talk to.</span></h2>
          <p className="mt-5 max-w-lg leading-7 text-brand-muted">For small businesses in Sheffield, Rotherham and beyond. We’ll help you find the right starting point and explain the details in plain English.</p>
          <ul className="confidence-list mt-7">
            <li><span aria-hidden="true">✓</span> Clear scope and a quote before work starts</li>
            <li><span aria-hidden="true">✓</span> Your feedback before your website goes live</li>
            <li><span aria-hidden="true">✓</span> Professional website development, with personal support from start to launch</li>
          </ul>
        </div>
        <div className="confidence-card">
          <span className="confidence-symbol" aria-hidden="true">↗</span>
          <p className="eyebrow">Your next step</p>
          <h3>{reviewAvailable ? 'Already have a website?' : 'Have a business in mind?'}</h3>
          <p>{reviewAvailable ? 'Start with a free review of your design, mobile experience and how easily customers can get in touch.' : 'Tell us what you do and what you’d like your website to achieve. We’ll talk through the options with you.'}</p>
          <div className="flex flex-wrap gap-3"><ButtonLink to={reviewAvailable ? '/free-review' : '/enquiry'}>{reviewAvailable ? 'Get my free website review' : 'Let’s talk about my website'} <span aria-hidden="true">↗</span></ButtonLink><CallLink /></div>
          <small>{reviewAvailable ? 'A useful first step. No obligation to buy.' : 'No technical knowledge needed. Just your ideas.'}</small>
        </div>
      </Container>
    </section>
  )
}

