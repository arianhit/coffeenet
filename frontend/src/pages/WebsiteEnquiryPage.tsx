import { normaliseDigits, useLanguage } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import Container from '../components/ui/Container'
import { siteConfig } from '../config/site'
import RequirementQuestion from '../features/enquiry/RequirementQuestion'
import { getEstimate, priceRange, requirementLabels, type Requirements } from '../features/enquiry/estimate'
import { responseError } from '../features/studio/api'

const designs = {
  coffee: { title: 'The Daily Fold — coffee shop website', id: 'coffee-v1', industry: 'Coffee shop & café', href: '/preview/coffee' },
  salon: { title: 'Bloom & Ritual — beauty salon website', id: 'salon-v1', industry: 'Beauty salon', href: '/preview/salon' },
  garage: { title: 'Northline Auto — garage website', id: 'garage-v1', industry: 'Garage & vehicle servicing', href: '/preview/garage' },
  general: { title: 'A different design / help me choose', id: 'general-enquiry', industry: 'Business website', href: '' },
  construction: { title: 'Form & Field — construction website', id: 'construction-v1', industry: 'Construction & building', href: '/preview/construction' },
  restaurant: { title: 'Anglo Saxon — restaurant & takeaway website', id: 'restaurant-v1', industry: 'Restaurant & takeaway', href: 'https://anglosaxon.net/' },
  barber: { title: 'The Good Cut — barber shop website', id: 'barber-v1', industry: 'Barber shop', href: '/preview/barber' },
}
type Design = keyof typeof designs

export default function WebsiteEnquiryPage() {
  const { t } = useLanguage();
  const [params] = useSearchParams()
  const requested = params.get('design')
  const [design, setDesign] = useState<Design>(requested === 'construction' || requested === 'restaurant' || requested === 'barber' || requested === 'garage' || requested === 'salon' || requested === 'coffee' ? requested : 'general')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [personName, setPersonName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')
  const request = useRef({ signature: '', id: '' })
  const sending = useRef(false)
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; personName?: string; phone?: string }>({})
  const successHeading = useRef<HTMLHeadingElement>(null)
  const selected = designs[design]
  const [step, setStep] = useState(0)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const [requirements, setRequirements] = useState<Requirements>({ existing: 'unsure', pages: 'unsure', features: [], support: 'unsure' })
  const estimate = getEstimate(requirements)
  const labels = requirementLabels(requirements)
  const stepTitles = ['What’s your business called?', 'What’s your name?', 'Where should we reply?', 'What number can we reach you on?', 'Which sample website would you like yours to look like?', 'Do you already have a website?', 'How many pages might you need?', 'What should your website do?', 'Would you like ongoing support?', 'Anything else we should know?']
  const finalStep = stepTitles.length - 1

  useEffect(() => {
    stepHeading.current?.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    if (status === 'sent') successHeading.current?.focus()
  }, [status])

  function addIdea(idea: string) {
    setMessage(current => current.trim() ? `${current.trim()}\n${idea}`.slice(0, 1200) : idea)
    document.getElementById('enquiry-message')?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current) return
    if (step < finalStep) {
      if (step === 0 && !name.trim()) {
        setFieldErrors({ name: 'Add your business name so we know who we’re helping.' })
        document.getElementById('enquiry-business')?.focus()
        return
      }
      if (step === 2 && (!email.trim() || !(document.getElementById('enquiry-email') as HTMLInputElement).validity.valid)) {
        setFieldErrors({ email: 'Enter a valid email address so we can reply.' })
        document.getElementById('enquiry-email')?.focus()
        return
      }
      if (step === 1 && !personName.trim()) { setFieldErrors({ personName: 'Enter your name so we know who to speak to.' }); document.getElementById('enquiry-person')?.focus(); return }
      if (step === 3 && phone.trim() && !/^[+\d\s().-]{7,40}$/.test(phone.trim())) { setFieldErrors({ phone: 'Enter a valid telephone number, or leave it blank.' }); document.getElementById('enquiry-phone')?.focus(); return }
      setFieldErrors({})
      setStep(current => current + 1)
      return
    }
    const personError = !personName.trim() ? 'Enter your name so we know who to speak to.' : undefined
    const phoneError = phone.trim() && !/^[+\d\s().-]{7,40}$/.test(phone.trim()) ? 'Enter a valid telephone number, or leave it blank.' : undefined
    const invalid = { personName: personError, phone: phoneError,
      name: name.trim() ? undefined : 'Add your business name so we know who we’re helping.',
      email: email.trim() && (document.getElementById('enquiry-email') as HTMLInputElement).validity.valid ? undefined : 'Enter a valid email address so we can reply.',
    }
    setFieldErrors(invalid)
    if (invalid.name || invalid.personName || invalid.email || invalid.phone) {
      setStep(invalid.name ? 0 : invalid.personName ? 1 : invalid.email ? 2 : 3)
      return
    }
    const payload = { email: email.trim(), message: message.trim(), requirements: { ...requirements, features: requirements.features.filter(feature => ['booking', 'payments', 'automation'].includes(feature)) }, designId: selected.id, business: { name: name.trim(), industry: selected.industry, offer: 'Website enquiry: ' + selected.title, location: '', services: requirements.features.some(feature => feature === 'simple' || feature === 'unsure') ? labels[2] : '', contact: `Contact name: ${personName.trim()}\nTelephone: ${phone.trim() || 'Not provided'}`, style: 'clean', colour: 'forest' } }
    const signature = JSON.stringify(payload)
    if (signature !== request.current.signature) request.current = { signature, id: crypto.randomUUID() }
    sending.current = true; setStatus('sending'); setError('')
    try {
      const response = await fetch('/api/quotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, requestId: request.current.id }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw await responseError(response)
      const result = await response.json()
      if (result?.ok !== true) throw new Error('Delivery wasn’t confirmed. Please try again.')
      setStatus('sent')
    } catch (error) { setError(error instanceof Error ? error.message : 'Please try again shortly.'); setStatus('idle') }
    finally { sending.current = false }
  }

  return (
    <section className="enquiry-page py-12 sm:py-20">
      <Container className="max-w-6xl!">
        <div className="enquiry-layout">
          <div className="enquiry-intro">
            <p className="eyebrow text-brand-orange">{t("A website shaped around your business")}</p>
            <h1 className="mt-5">{t("A practical website.")}<br /><span className="hero-emphasis">{t("Built around you.")}</span></h1>
            <p className="mt-6 leading-8 text-brand-muted">{t("Tell us what your website needs to do. We’ll save your requirements and any chosen example, then show an indicative website build range.")}</p>
            <Link className="enquiry-preview-link" to="/enquiry">{t("Looking for a workplace visit or business improvements? Start here ")}<span aria-hidden="true">↗</span></Link>
            <div className="enquiry-reassurance"><span aria-hidden="true">↗</span><div><strong>{t("Small form. Big possibilities.")}</strong><p>{t("A few simple questions, then an estimated price range. We can help you decide what you need.")}</p></div></div>
            <ul className="enquiry-promises"><li>{t("✓ Free, no-obligation conversation")}</li><li>{t("✓ A personal reply about your business")}</li><li>{t("✓ Your chosen preview travels with your enquiry")}</li></ul>
            <Link className="enquiry-preview-link" to="/website-studio">{t("Explore your future website ")}<span aria-hidden="true">↗</span></Link>
            <p className="mt-6 text-sm text-brand-muted">{t("Prefer a chat? ")}<Link className="inline-flex min-h-11 items-center font-semibold text-brand-orange underline underline-offset-4" to="/book-a-call">{t("Book a call")}</Link></p>
            <p className="text-sm text-brand-muted">{t("Or email ")}<a className="inline-flex min-h-11 items-center font-semibold text-brand-orange underline underline-offset-4" href={siteConfig.emailHref}>{siteConfig.email}</a></p>
          </div>
          {status === 'sent' ? (
            <div className="enquiry-form enquiry-success" role="status">
              <span className="enquiry-success-icon" aria-hidden="true">✓</span>
              <p className="eyebrow text-brand-orange">{t("Enquiry saved · Your estimate")}</p>
              <h2 ref={successHeading} tabIndex={-1} className="mt-4">{t("Your enquiry is in.")}</h2>
              <p className="mt-5 leading-7 text-brand-muted">{t("We’ll reply to ")}<strong className="enquiry-email">{email.trim()}</strong>{t(" about your website. Your message and design preference have been saved together.")}</p>
              <div className="enquiry-estimate"><p className="eyebrow">{t("Estimated website build")}</p><strong>{t(priceRange(estimate))}</strong><p>{estimate.reason}</p><small>{t("This is an indicative range, not a fixed quote. Custom work may exceed it. We’ll confirm scope and price before work starts. Hosting, domains, paid services and maintenance are quoted separately.")}</small>{requirements.pages === 'unsure' && <small>{t("We’ve assumed up to five pages until we discuss your needs.")}</small>}</div>
              <div className="enquiry-next"><strong>{t("What happens next?")}</strong><p>{t("We’ll look through your ideas and get in touch to talk about the right approach for your business.")}</p></div>
              <p className="mt-4 break-all text-xs text-brand-muted">{t("Reference: ")}{request.current.id}</p>
              <Link to="/" className="studio-primary mt-7">{t("Back to Coffeenet ↗")}</Link>
            </div>
          ) : (
            <form className="enquiry-form" onSubmit={submit} noValidate aria-label={t("Send a website enquiry")} aria-busy={status === 'sending'}>
              <div className="enquiry-step-meta"><p className="eyebrow text-brand-orange">{t("Step ")}{step + 1}{t(" of ")}{stepTitles.length}</p><span className="enquiry-time">{t(step === finalStep ? 'One last look' : 'A few quick questions')}</span></div>
              <div className="enquiry-progress" role="progressbar" aria-label={t("Enquiry progress")} aria-valuemin={1} aria-valuemax={stepTitles.length} aria-valuenow={step + 1}>{stepTitles.map((title, index) => <span key={title} className={index <= step ? 'is-complete' : ''} />)}</div>
              <div className="enquiry-form-heading"><h2 ref={stepHeading} tabIndex={-1}>{t(stepTitles[step])}</h2></div>
              <p className="enquiry-form-note">{t("An estimate for your website build. No payment, no commitment.")}</p>
              <fieldset disabled={status === 'sending'}>
                <legend className="sr-only">{t("Your website enquiry details")}</legend>
                <div className="enquiry-fields">
                  <div hidden={step !== 0}><label className="studio-label" htmlFor="enquiry-business">{t("Business name")}</label><input id="enquiry-business" className="review-input" required pattern=".*\S.*" maxLength={80} autoComplete="organization" value={name} onChange={event => { setName(event.target.value); setFieldErrors(current => ({ ...current, name: undefined })) }} placeholder={t("e.g. The Corner Café")} aria-invalid={!!fieldErrors.name || undefined} aria-describedby={fieldErrors.name ? 'enquiry-name-error' : undefined} />{fieldErrors.name && <p id="enquiry-name-error" className="enquiry-field-error" role="alert">{t(fieldErrors.name)}</p>}</div>
                  <div hidden={step !== 1}><label className="studio-label" htmlFor="enquiry-person">{t("Your name")}</label><input id="enquiry-person" className="review-input" required maxLength={80} autoComplete="name" value={personName} onChange={event => { setPersonName(event.target.value); setFieldErrors(current => ({ ...current, personName: undefined })) }} placeholder={t("e.g. Alex Taylor")} aria-invalid={!!fieldErrors.personName || undefined} aria-describedby={fieldErrors.personName ? 'enquiry-person-error' : undefined} />{fieldErrors.personName && <p id="enquiry-person-error" className="enquiry-field-error" role="alert">{t(fieldErrors.personName)}</p>}</div>
                  <div hidden={step !== 3}><label className="studio-label" htmlFor="enquiry-phone">{t("Telephone number ")}<span className="studio-optional">{t("(optional)")}</span></label><input id="enquiry-phone" className="review-input" type="tel" maxLength={40} autoComplete="tel" value={phone} onChange={event => { setPhone(normaliseDigits(event.target.value)); setFieldErrors(current => ({ ...current, phone: undefined })) }} placeholder={t("e.g. 07700 900123")} aria-invalid={!!fieldErrors.phone || undefined} aria-describedby={fieldErrors.phone ? 'enquiry-phone-error' : 'enquiry-phone-hint'} /><p id="enquiry-phone-hint" className="enquiry-hint">{t("Add a number if you’d like us to discuss your enquiry by phone. You can leave it blank.")}</p>{fieldErrors.phone && <p id="enquiry-phone-error" className="enquiry-field-error" role="alert">{t(fieldErrors.phone)}</p>}</div>
                  <div hidden={step !== 2}><label className="studio-label" htmlFor="enquiry-email">{t("Email address")}</label><input id="enquiry-email" className="review-input" required type="email" maxLength={254} autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setFieldErrors(current => ({ ...current, email: undefined })) }} placeholder={t("you@yourbusiness.co.uk")} aria-invalid={!!fieldErrors.email || undefined} aria-describedby={fieldErrors.email ? 'enquiry-email-error' : 'enquiry-email-hint'} /><p id="enquiry-email-hint" className="enquiry-hint">{t("Where we’ll send your personal reply.")}</p>{fieldErrors.email && <p id="enquiry-email-error" className="enquiry-field-error" role="alert">{t(fieldErrors.email)}</p>}</div>
                  <div hidden={step !== 4} className="enquiry-design"><label className="studio-label" htmlFor="enquiry-design">{t("Website design preference")}</label><p className="enquiry-hint" id="enquiry-design-hint">{t("* This is a design preference, not a purchase. Choose a sample website as inspiration, or select “A different design / help me choose”.")}</p><select className="review-input" id="enquiry-design" aria-describedby="enquiry-design-hint" value={design} onChange={event => setDesign(event.target.value as Design)}>{Object.entries(designs).map(([key, value]) => <option key={key} value={key}>{t(value.title)}</option>)}</select>{selected.href && <Link to={selected.href} className="enquiry-chosen-preview"><img src={design === 'restaurant' ? '/demos/restaurant/anglo-saxon.png' : `/demos/${design}/${design === 'construction' ? 'exterior' : design === 'garage' ? 'workshop' : design === 'barber' ? 'shop' : design === 'coffee' ? 'cafe' : design}.jpg`} alt="" /><span><strong>{t("Your chosen inspiration")}</strong><span>{t("View this website preview ↗")}</span></span></Link>}</div>
                  <div hidden={step < 5 || step > 8}>{step >= 5 && step <= 8 && <RequirementQuestion index={step - 5} value={requirements} onChange={setRequirements} />}</div><div hidden={step !== 9}><label className="studio-label" htmlFor="enquiry-message">{t("What would you like? ")}<span className="studio-optional">{t("(optional)")}</span></label><textarea id="enquiry-message" className="review-input" rows={4} maxLength={1200} value={message} onChange={event => setMessage(event.target.value)} placeholder={t("A few words about your idea, or a question you’d like to ask…")} /><p className="enquiry-hint">{t("Need a starting point? Tap an idea to add it to your message.")}</p><div className="enquiry-ideas">{['I need my first website.', 'My website needs a refresh.', 'I’d like more enquiries.'].map(idea => <button type="button" key={idea} onClick={() => addIdea(t(idea))}>+ {t(idea)}</button>)}</div></div>
                </div>
                {error && <p role="alert" className="enquiry-delivery-error">{t("We couldn’t confirm delivery. ")}{t(error)}{t(" Your details are still here — you can try again.")}</p>}
                <div className="enquiry-step-actions">{step > 0 && <button type="button" className="studio-secondary" onClick={() => { setError(''); setStep(current => current - 1) }}>{t("← Back")}</button>}<button className="studio-primary enquiry-submit" disabled={status === 'sending'}>{t(status === 'sending' ? 'Sending your enquiry…' : step === finalStep ? 'Send enquiry & see my estimate →' : 'Next →')}</button></div>
                <p className="enquiry-privacy">{t(step === finalStep ? 'By selecting “Send enquiry & see my estimate”, you send your details to Coffeenet for a reply. Your estimate appears once your enquiry is saved.' : 'We’ll use your details to reply about your website.')} <Link to="/privacy">{t("Privacy policy")}</Link></p>
              </fieldset>
            </form>
          )}
        </div>
      </Container>
    </section>
  )
}



