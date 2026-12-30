import { normaliseDigits, useLanguage } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import Container from '../components/ui/Container'
import { siteConfig } from '../config/site'

const reviewEndpoint = '/api/reviews'
const steps = [
  { title: 'What’s your website address?', hint: 'No website yet? You can skip this and we’ll help you get started.' },
  { title: 'What’s your business called?', hint: 'Tell us the name your customers know you by. You can skip this too.' },
  { title: 'Where is your business based?', hint: 'A town or area is enough — no full address needed. This is optional.' },
  { title: 'Where should we get back to you?', hint: 'Choose email or phone. We only need one to reply to your request.' },
]

export default function FreeReviewPage() {
  const { t } = useLanguage();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [step, setStep] = useState(0)
  const [details, setDetails] = useState({ website: '', businessName: '', address: '', email: '', phone: '' })
  const [contactMethod, setContactMethod] = useState<'email' | 'phone'>('email')
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const sending = useRef(false)
  const request = useRef({ signature: '', id: '' })
  const lastStep = step === steps.length - 1
  const field = (['website', 'businessName', 'address', contactMethod] as const)[step]

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [step, status === 'sent'])

  function validateStep() {
    const value = details[field].trim()
    let message = ''
    if (field === 'website' && value) {
      try {
        const parsed = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`)
        if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.') || parsed.username || parsed.password) {
          throw new Error('Invalid website')
        }
      } catch {
        message = 'Enter a website address like yourbusiness.co.uk, or clear it to skip.'
      }
    }
    if (lastStep) {
      if (!value) message = `Add your ${contactMethod === 'email' ? 'email address' : 'phone number'} so we can get back to you.`
      else if (contactMethod === 'email' && !input.current?.validity.valid) message = 'Enter a valid email address, like you@yourbusiness.co.uk.'
      else if (contactMethod === 'phone' && (!/^[+\d\s().-]+$/.test(value) || value.replace(/\D/g, '').length < 7)) message = 'Enter a phone number we can reach you on.'
    }
    setError(message)
    if (message) input.current?.focus()
    return !message
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current || !validateStep()) return
    if (!lastStep) {
      setStep(current => current + 1)
      return
    }


    const address = details.website.trim()
    const website = address ? new URL(/^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address}`).href : ''
    const payload = { email: contactMethod === 'email' ? details.email.trim() : '', phone: contactMethod === 'phone' ? details.phone.trim() : '', website, businessName: details.businessName.trim(), address: details.address.trim() }
    const signature = JSON.stringify(payload)
    if (signature !== request.current.signature) request.current = { signature, id: crypto.randomUUID() }
    sending.current = true
    setStatus('sending')
    try {
      const response = await fetch(reviewEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...payload, requestId: request.current.id }),
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw new Error('Request failed')
      const result: unknown = await response.json()
      if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true) {
        throw new Error('Request not confirmed')
      }
      setStatus('sent')
    } catch {
      setStatus('error')
    } finally {
      sending.current = false
    }
  }

  return (
    <section className="px-0 py-12 sm:py-20">
      <Container className="max-w-2xl!">
        <div className="text-center">
          <p className="eyebrow text-brand-orange">{t("Free website review")}</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-[-0.045em] sm:text-5xl">{t("A little feedback.")}<br /><span className="hero-emphasis">{t("A clearer way forward.")}</span></h1>
          <p className="mx-auto mt-5 max-w-md leading-7 text-brand-muted">{t("Website advice is one part of our practical business support. Share a few details for a free initial website review, or help with your first website. Any implementation work is quoted separately.")}</p>
          <p className="mt-4 text-sm font-semibold text-brand-navy">{t("Free. No obligation. No technical know-how needed.")}</p>
        </div>

        <p className="mx-auto mt-6 max-w-md text-center text-sm leading-6 text-brand-muted">{t("For help with everyday processes, admin or technology, ")}<Link className="font-semibold underline underline-offset-4" to={siteConfig.primaryCta.to}>{t(siteConfig.primaryCta.label)}</Link>.</p>

        <div className="mt-9 rounded-3xl border border-brand-navy/10 bg-white p-6 shadow-sm sm:p-9">
          {status === 'sent' ? (
            <div role="status" className="py-8 text-center">
              <span aria-hidden="true" className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-2xl text-brand-orange">✓</span>
              <h2 ref={heading} tabIndex={-1} className="mt-5 text-2xl font-bold outline-none">{t("Your request is in.")}</h2>
              <p className="mt-3 leading-7 text-brand-muted">{t("Thanks for getting in touch. We’ll contact you using the details you provided to help with your next steps.")}</p>
              <Link to="/" className="mt-6 inline-block font-semibold text-brand-orange underline underline-offset-4">{t("Back to Coffeenet")}</Link>
            </div>
          ) : (
            <form onSubmit={submitReview} noValidate aria-label={t("Request a free website review")} aria-busy={status === 'sending'}>
              <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
                <p>{t("Step ")}{step + 1}{t(" of ")}{steps.length}</p>
                <p>{t(lastStep ? 'Last step' : 'Quick & easy')}</p>
              </div>
              <div role="progressbar" aria-label={t("Review request progress")} aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} className="mt-3 flex gap-2">
                {steps.map((item, index) => <span key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= step ? 'bg-brand-orange' : 'bg-brand-navy/10'}`} />)}
              </div>
              <h2 ref={heading} tabIndex={-1} className="mt-8 text-2xl font-semibold tracking-tight outline-none">{t(steps[step].title)}</h2>
              <p id="step-hint" className="mt-3 text-sm leading-6 text-brand-muted">{t(steps[step].hint)}</p>

              {lastStep && (
                <fieldset className="mt-5" disabled={status === 'sending'}>
                  <legend className="sr-only">{t("Preferred contact method")}</legend>
                  <div className="flex flex-wrap gap-3">
                    {(['email', 'phone'] as const).map(method => (
                      <label key={method} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${contactMethod === method ? 'border-brand-orange bg-brand-orange/10' : 'border-brand-navy/15'}`}>
                        <input type="radio" name="contactMethod" value={method} checked={contactMethod === method} onChange={() => { setContactMethod(method); setError(''); setStatus('idle') }} className="accent-brand-orange" />
                        {t(method === 'email' ? 'Email me' : 'Call me')}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="mt-6">
                <label htmlFor={`review-${field}`} className="block text-sm font-semibold">
                  {t({ website: 'Website address', businessName: 'Business name', address: 'Town or area', email: 'Email address', phone: 'Phone number' }[field])}
                  {!lastStep && <span className="font-normal text-brand-muted">{t(" (optional)")}</span>}
                </label>
                <input
                  key={field}
                  ref={input}
                  id={`review-${field}`}
                  name={field}
                  type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
                  inputMode={field === 'email' ? 'email' : field === 'phone' ? 'tel' : field === 'website' ? 'url' : 'text'}
                  autoComplete={{ website: 'url', businessName: 'organization', address: 'address-level2', email: 'email', phone: 'tel' }[field]}
                  autoCapitalize={['email', 'website'].includes(field) ? 'none' : undefined}
                  spellCheck={false}
                  maxLength={{ website: 2048, businessName: 200, address: 1000, email: 254, phone: 50 }[field]}
                  placeholder={t({ website: 'yourbusiness.co.uk', businessName: 'e.g. The Corner Café', address: 'e.g. Rotherham', email: 'you@yourbusiness.co.uk', phone: 'e.g. 07700 900123' }[field])}
                  value={details[field]}
                  onChange={event => { setDetails(current => ({ ...current, [field]: field === 'phone' ? normaliseDigits(event.target.value) : event.target.value })); setError(''); if (status === 'error') setStatus('idle') }}
                  required={lastStep}
                  aria-describedby={error ? 'step-hint step-error' : 'step-hint'}
                  aria-invalid={!!error || undefined}
                  className="review-input"
                  readOnly={status === 'sending'}
                />
                {error && <p id="step-error" role="alert" className="mt-3 text-sm text-brand-orange-dark">{t(error)}</p>}
              </div>

              {status === 'error' && <p role="alert" className="mt-5 rounded-xl bg-brand-orange-soft p-4 text-sm text-brand-orange-dark">{t("We couldn’t confirm your request. Your details are still here — please try again in a moment.")}</p>}
              <div className="mt-8 flex items-center gap-3">
                {step > 0 && <button type="button" disabled={status === 'sending'} onClick={() => { setStep(current => current - 1); setError(''); setStatus('idle') }} className="min-h-12 rounded-full border border-brand-navy/20 px-5 py-3 text-sm font-semibold transition hover:bg-brand-soft disabled:opacity-60">{t("Back")}</button>}
                <button type="submit" disabled={status === 'sending'} className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-brand-orange px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:opacity-60">
                  {t(status === 'sending' ? 'Sending your request…' : lastStep ? 'Submit my free review request' : details[field].trim() ? 'Next →' : 'Skip / Next →')}
                </button>
              </div>
              {lastStep && <p className="mt-4 text-center text-xs leading-5 text-brand-muted">{t("We’ll use your details to get back to you about your free review. ")}<Link className="underline" to="/privacy">{t("Privacy policy")}</Link></p>}
            </form>
          )}
        </div>

        <div className="mx-auto mt-8 max-w-md">
          <h2 className="text-center text-sm font-semibold">{t("What we’ll look at")}</h2>
          <ul className="mt-4 space-y-3 text-sm text-brand-muted">
            {['How your website looks and works on a phone', 'How clearly it explains what you offer', 'How easy it is for customers to get in touch'].map(item => <li key={item} className="flex gap-3"><span aria-hidden="true" className="text-brand-orange">✓</span>{t(item)}</li>)}
          </ul>
          <p className="mt-5 text-sm leading-6 text-brand-muted">{t("Starting from scratch? We’ll talk through what your business needs from its first website.")}</p>
        </div>
      </Container>
    </section>
  )
}



