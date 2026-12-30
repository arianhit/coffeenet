import { useLanguage } from '../../i18n/LanguageProvider'
import { useRef, useState, type FormEvent } from 'react'
import { responseError } from '../studio/api'

export default function ConstructionQuote({ variant = 'construction' }: { variant?: 'construction' | 'restaurant' }) {
  const { t } = useLanguage();
  const restaurant = variant === 'restaurant'
  const brand = restaurant ? 'Ciao!' : 'Form & Field'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')
  const sending = useRef(false)
  const request = useRef({ signature: '', id: '' })
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current) return
    const payload = { email: email.trim(), message: message.trim(), designId: restaurant ? 'restaurant-v1' : 'construction-v1', business: { name: name.trim(), industry: restaurant ? 'Restaurant & takeaway' : 'Construction & building', offer: `Website quote enquiry for the ${brand} showcase.`, location: '', services: restaurant ? 'Online menu\nFood ordering\nOffers & checkout' : 'Extensions\nRenovations\nNew builds', contact: '', style: 'bold', colour: 'clay' } }
    const signature = JSON.stringify(payload)
    if (signature !== request.current.signature) request.current = { signature, id: crypto.randomUUID() }
    sending.current = true; setStatus('sending'); setError('')
    try {
      const response = await fetch('/api/quotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, requestId: request.current.id }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw await responseError(response)
      const result = await response.json()
      if (result?.ok !== true) throw new Error('We couldn’t confirm delivery. Please try again.')
      setStatus('sent')
    } catch (error) { setError(error instanceof Error ? error.message : 'Please try again shortly.'); setStatus('idle') }
    finally { sending.current = false }
  }
  return <section className="contract-quote contract-wrap">
    <div><p className="contract-kicker">{t("YOUR BUSINESS. THIS STANDARD OF WEBSITE.")}</p><h1>{t("Let’s make")}<br />{t("it ")}<em>{t("yours.")}</em></h1><p>{t("You’ve had a look around. Now imagine your name above the door, ")}{t(restaurant ? 'your food on the menu' : 'your projects in the gallery')}{t(", and your next customer getting in touch.")}</p><p>{t("Tell Coffeenet a little about your business. We’ll send a quote to tailor this design and launch your website.")}</p><div className="contract-quote-note"><strong>{t("Your quote can cover")}</strong><ul><li>{t("Your branding, words and photography")}</li><li>{t(restaurant ? 'Your menu, offers, ordering and checkout' : 'The pages and enquiry forms you need')}</li><li>{t("Mobile finishing touches and website launch")}</li></ul></div></div>
    {status === 'sent' ? <div className="contract-enquiry" role="status"><p className="contract-kicker">{t("THANK YOU")}</p><h2>{t("Your website request is in.")}</h2><p>{t("Coffeenet will reply to ")}{email}{t(". The ")}{brand}{t(" design is attached to your enquiry.")}</p><small>{t("Reference: ")}{request.current.id}</small></div> : <form className="contract-enquiry" onSubmit={submit} aria-label={t(restaurant ? 'Request this restaurant website' : 'Request this construction website')} aria-busy={status === 'sending'}><p className="contract-kicker">{t("A FREE, NO-OBLIGATION WEBSITE QUOTE")}</p><fieldset disabled={status === 'sending'}><label htmlFor="contract-business">{t("Your business name")}<input id="contract-business" required pattern=".*\S.*" maxLength={80} autoComplete="organization" value={name} onChange={event => setName(event.target.value)} placeholder={t(restaurant ? 'Your restaurant or takeaway' : 'Your building company')} /></label><label htmlFor="contract-email">{t("Email address")}<input id="contract-email" required type="email" maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder={t("you@yourbusiness.co.uk")} /></label><label htmlFor="contract-message">{t("What would you like? ")}<span>{t("(optional)")}</span><textarea id="contract-message" rows={4} maxLength={2000} value={message} onChange={event => setMessage(event.target.value)} placeholder={t("A new website, a better project gallery, more enquiries…")} /></label>{error && <p role="alert">{t("We couldn’t confirm your request. ")}{t(error)}{t(" Your details are still here.")}</p>}<button className="contract-button" type="submit">{t(status === 'sending' ? 'Sending…' : 'Request my website quote ↗')}</button><p className="contract-form-note">{t("This sends a website enquiry to Coffeenet, not ")}{t(restaurant ? 'a food order' : 'a building-work request')}{t(". We’ll use your details to reply about your website.")}</p></fieldset></form>}
  </section>
}
