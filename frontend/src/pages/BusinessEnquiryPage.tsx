import { normaliseDigits, useLanguage } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import Container from '../components/ui/Container'
import { siteConfig } from '../config/site'
import { businessEnquiryFields, businessHelpOptions, type BusinessEnquiryDetails, type BusinessHelp } from '../features/enquiry/business'
import { responseError } from '../features/studio/api'

export default function BusinessEnquiryPage() {
  const { t } = useLanguage();
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [help, setHelp] = useState<BusinessHelp>(businessHelpOptions.find(option => option.value === params.get('type'))?.value ?? '')
  const [details, setDetails] = useState<BusinessEnquiryDetails>({ name: '', industry: '', location: '', personName: '', email: '', phone: '' })
  const [message, setMessage] = useState('')
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [fieldError, setFieldError] = useState('')
  const [deliveryError, setDeliveryError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(0)
  const successHeading = useRef<HTMLHeadingElement>(null)
  const sending = useRef(false)
  const request = useRef({ signature: '', id: '' })
  const finalStep = businessEnquiryFields.length + 1
  const selectedHelp = businessHelpOptions.find(option => option.value === help)
  const title = step === 0 ? 'What would you like help with?' : step === finalStep ? 'What would you like to improve?' : businessEnquiryFields[step - 1].title

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (previousStep.current !== step) heading.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    previousStep.current = step
  }, [step])

  useEffect(() => {
    if (!fieldError) return
    const id = step === 0 ? 'business-help-visit' : `business-enquiry-${businessEnquiryFields[step - 1]?.key}`
    document.getElementById(id)?.focus()
  }, [fieldError, step])

  useEffect(() => { if (status === 'sent') successHeading.current?.focus() }, [status])

  function validate(index: number) {
    if (index === 0) return selectedHelp ? '' : 'Choose what you would like help with. You can select “Help me find a starting point”.'
    const field = businessEnquiryFields[index - 1]
    if (!field) return ''
    const value = details[field.key].trim()
    if (field.required && !value) return `Please add your ${field.label.toLowerCase()}.`
    if (value.length > field.maxLength) return `Use no more than ${field.maxLength} characters.`
    if (field.key === 'email' && !(document.getElementById('business-enquiry-email') as HTMLInputElement).validity.valid) return 'Enter a valid email address so we can reply.'
    if (field.key === 'phone' && value && (!/^[+\d\s().-]{7,40}$/.test(value) || value.replace(/\D/g, '').length < 7)) return 'Enter a valid telephone number, or leave it blank.'
    return ''
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current) return
    setDeliveryError('')
    if (step < finalStep) {
      const error = validate(step)
      setFieldError(error)
      if (error) return
      if (step === 0 && help === 'website') { navigate('/enquiry?type=website'); return }
      setStep(current => current + 1)
      return
    }
    for (let index = 0; index < finalStep; index++) {
      const error = validate(index)
      if (error) { setStep(index); setFieldError(error); return }
    }
    const payload = {
      email: details.email.trim(), message: message.trim(), designId: 'general-enquiry',
      business: {
        name: details.name.trim(), industry: details.industry.trim(), location: details.location.trim(),
        offer: `Business improvement enquiry: ${selectedHelp!.label}`, services: selectedHelp!.label,
        contact: `Contact name: ${details.personName.trim()}\nTelephone: ${details.phone.trim() || 'Not provided'}`,
        style: 'clean', colour: 'forest',
      },
    }
    const signature = JSON.stringify(payload)
    if (signature !== request.current.signature) request.current = { signature, id: crypto.randomUUID() }
    sending.current = true
    setStatus('sending')
    try {
      const response = await fetch('/api/quotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, requestId: request.current.id }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw await responseError(response)
      const result = await response.json()
      if (result?.ok !== true) throw new Error('Delivery was not confirmed. Please try again.')
      setStatus('sent')
    } catch (error) {
      setDeliveryError(error instanceof Error ? error.message : 'Please try again shortly.')
      setStatus('idle')
    } finally { sending.current = false }
  }

  return <section className="enquiry-page business-enquiry-page py-12 sm:py-20">
    <Container className="max-w-6xl!">
      <div className="enquiry-layout">
        <div className="enquiry-intro">
          <p className="eyebrow text-brand-orange">{t("Any business. Any industry.")}</p>
          <h1 className="mt-5">{help === 'visit' ? <>{t("Request a ")}<span className="hero-emphasis">{t("Free Business Visit.")}</span></> : <>{t("Let’s make your business ")}<span className="hero-emphasis">{t("work better.")}</span></>}</h1>
          <p className="mt-6 leading-8 text-brand-muted">{t("We help small businesses find and fix the processes that waste their time and money. Tell us how your business works and what gets in the way. We will arrange a free initial visit and discuss practical improvements, from clearer processes to useful automation or technology.")}</p>
          <div className="enquiry-reassurance"><span aria-hidden="true">↗</span><div><strong>{t("Your first business visit is free.")}</strong><p>{t("We come to your workplace, listen and understand how you work. A practical improvement plan starts from £99 and a tailored implementation project from £199. Any paid work is agreed separately. Monthly support from £29 is optional.")}</p></div></div>
          <ul className="enquiry-promises"><li>{t("✓ A free initial visit, with no obligation")}</li><li>{t("✓ Practical help shaped around your business")}</li><li>{t("✓ A personal reply about your next step")}</li></ul>
          <p className="mt-6 text-sm text-brand-muted">{t("Prefer to speak first? ")}<Link className="inline-flex min-h-11 items-center font-semibold text-brand-orange underline underline-offset-4" to="/book-a-call">{t("Book a free business improvement conversation")}</Link></p>
          <Link className="enquiry-preview-link" to="/enquiry?type=website">{t("Have a website project in mind? Website enquiry ")}<span aria-hidden="true">↗</span></Link>
          <p className="mt-4 text-sm text-brand-muted">{t("Or email ")}<a className="inline-flex min-h-11 items-center font-semibold text-brand-orange underline underline-offset-4" href={siteConfig.emailHref}>{siteConfig.email}</a></p>
        </div>
        {status === 'sent' ? <div className="enquiry-form enquiry-success" role="status">
          <span className="enquiry-success-icon" aria-hidden="true">✓</span>
          <p className="eyebrow text-brand-orange">{t("Business enquiry saved")}</p>
          <h2 ref={successHeading} tabIndex={-1} className="mt-4">{t("Your enquiry is in.")}</h2>
          <p className="mt-5 leading-7 text-brand-muted">{t("We will reply to ")}<strong className="enquiry-email">{details.email.trim()}</strong>{t(" about ")}{details.name.trim()}{t(" and your request for ")}{t(selectedHelp?.label.toLowerCase())}.</p>
          <div className="enquiry-next"><strong>{t("What happens next?")}</strong><p>{t("We will review your challenges and contact you to discuss the next step. If you have requested a free visit, we will confirm a suitable date and what we will look at together. This form does not reserve a visit time.")}</p></div>
          <p className="mt-5 text-sm leading-7 text-brand-muted">{t("Your initial business visit is free. If you choose to go further, fixed assessments start from £99 and tailored projects from £199. We agree the scope and total cost before any paid work starts. Monthly support from £29 is optional.")}</p>
          <p className="mt-4 break-all text-xs text-brand-muted">{t("Reference: ")}{request.current.id}</p>
          <Link to="/" className="studio-primary mt-7">{t("Back to Coffeenet ↗")}</Link>
        </div> : <form className="enquiry-form" aria-label={t("Send a business enquiry")} aria-busy={status === 'sending'} onSubmit={submit} noValidate>
          <div className="enquiry-step-meta"><p className="eyebrow text-brand-orange">{t("Step ")}{step + 1}{t(" of ")}{finalStep + 1}</p><span className="enquiry-time">{t(step === finalStep ? 'Your next step' : 'A few simple questions')}</span></div>
          <div className="enquiry-progress" role="progressbar" aria-label={t("Enquiry progress")} aria-valuemin={1} aria-valuemax={finalStep + 1} aria-valuenow={step + 1}>{Array.from({ length: finalStep + 1 }, (_, index) => <span key={index} className={index <= step ? 'is-complete' : ''} />)}</div>
          <div className="enquiry-form-heading"><h2 ref={heading} tabIndex={-1}>{t(title)}</h2></div>
          <p className="enquiry-form-note">{t("Your initial visit is free. Further work is agreed separately.")}</p>
          <fieldset disabled={status === 'sending'}>
            <legend className="sr-only">{t("Your business enquiry details")}</legend>
            <div className="enquiry-fields">
              <div hidden={step !== 0}>
                <div className="requirement-options">{businessHelpOptions.map(option => <label key={option.value} className={help === option.value ? 'is-selected' : ''}>
                  <input id={`business-help-${option.value}`} type="radio" name="business-help" value={option.value} checked={help === option.value} onChange={() => { setHelp(option.value); setFieldError('') }} aria-describedby={fieldError && step === 0 ? 'business-help-error' : undefined} />
                  <span><strong>{t(option.label)}</strong><small>{t(option.hint)}</small></span>
                </label>)}</div>
                {fieldError && step === 0 && <p id="business-help-error" className="enquiry-field-error" role="alert">{t(fieldError)}</p>}
              </div>
              {businessEnquiryFields.map((field, index) => <div key={field.key} hidden={step !== index + 1}>
                <label className="studio-label" htmlFor={`business-enquiry-${field.key}`}>{t(field.label)}{!field.required && <span className="studio-optional">{t(" (optional)")}</span>}</label>
                <input id={`business-enquiry-${field.key}`} className="review-input" type={field.type} required={field.required} maxLength={field.maxLength} autoComplete={field.autoComplete} placeholder={t(field.placeholder)} value={details[field.key]} onChange={event => { setDetails(current => ({ ...current, [field.key]: field.key === 'phone' ? normaliseDigits(event.target.value) : event.target.value })); setFieldError('') }} aria-invalid={step === index + 1 && !!fieldError || undefined} aria-describedby={`business-enquiry-${field.key}-hint${step === index + 1 && fieldError ? ` business-enquiry-${field.key}-error` : ''}`} />
                <p id={`business-enquiry-${field.key}-hint`} className="enquiry-hint">{t(field.hint)}</p>
                {fieldError && step === index + 1 && <p id={`business-enquiry-${field.key}-error`} className="enquiry-field-error" role="alert">{t(fieldError)}</p>}
              </div>)}
              <div hidden={step !== finalStep}>
                <div className="business-enquiry-summary"><strong>{details.name}</strong><p>{details.industry} · {details.location}</p><p>{t(selectedHelp?.label)}</p><p className="break-words">{t("Reply to ")}{details.email}</p></div>
                <label className="studio-label" htmlFor="business-enquiry-message">{t("Your challenges or questions ")}<span className="studio-optional">{t("(optional)")}</span></label>
                <textarea id="business-enquiry-message" className="review-input" rows={5} maxLength={1200} value={message} onChange={event => setMessage(event.target.value)} placeholder={t("Which processes waste your time or money? What gets missed or needs doing twice? What would you like to improve?")} aria-describedby="business-enquiry-message-hint" />
                <p id="business-enquiry-message-hint" className="enquiry-hint">{t("It is fine if you are unsure. Please leave passwords, customer records and sensitive documents out of this initial enquiry.")}</p>
                <div className="enquiry-ideas">{['We spend too much time on admin.', 'Enquiries and follow-ups get missed.', 'We need help finding where to start.'].map(idea => <button key={idea} type="button" onClick={() => { setMessage(current => (current.trim() ? `${current.trim()}\n${t(idea)}` : t(idea)).slice(0, 1200)); document.getElementById('business-enquiry-message')?.focus() }}>+ {t(idea)}</button>)}</div>
              </div>
            </div>
            {deliveryError && <p role="alert" className="enquiry-delivery-error">{t("We couldn’t confirm delivery. ")}{t(deliveryError)}{t(" Your details are still here — you can try again.")}</p>}
            <div className="enquiry-step-actions">{step > 0 && <button type="button" className="studio-secondary" onClick={() => { setStep(current => current - 1); setFieldError(''); setDeliveryError('') }}>{t("← Back")}</button>}<button className="studio-primary enquiry-submit" disabled={status === 'sending'}>{t(status === 'sending' ? 'Sending your enquiry…' : step === finalStep ? 'Send my enquiry →' : 'Next →')}</button></div>
            <p className="enquiry-privacy">{t("We use your details to respond and arrange any agreed next step. ")}<Link to="/privacy">{t("Privacy policy")}</Link></p>
          </fieldset>
        </form>}
      </div>
    </Container>
  </section>
}
