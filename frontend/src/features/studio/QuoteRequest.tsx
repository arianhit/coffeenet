import { useLanguage } from '../../i18n/LanguageProvider'
import { useRef, useState, type FormEvent } from 'react'
import type { Business } from './model'
import { responseError } from './api'

export default function QuoteRequest({ business }: { business: Business }) {
  const { t } = useLanguage();
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const sending = useRef(false)
  const request = useRef({ signature: '', id: '' })
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current || !email.trim()) return
    sending.current = true
    setStatus('sending')
    setError('')
    const payload = { email: email.trim(), message: message.trim(), business }
    const signature = JSON.stringify(payload)
    if (request.current.signature !== signature) request.current = { signature, id: crypto.randomUUID() }
    try {
      const response = await fetch('/api/quotes', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...payload, requestId: request.current.id }),
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw await responseError(response)
      const result: unknown = await response.json()
      if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true) throw new Error('Not confirmed')
      setStatus('sent')
      setReference(request.current.id)
    } catch (error) { setStatus('error'); setError(error instanceof Error ? error.message : 'Please try again shortly.') }
    finally { sending.current = false }
  }

  return <section className="studio-quote" id="studio-quote" aria-labelledby="quote-title">
    <div><p className="eyebrow text-brand-orange-light">{t("From idea to open for business")}</p><h2 id="quote-title" className="mt-4 text-3xl font-semibold tracking-tight">{t("Let’s finish and launch")}<br />{t("your website.")}</h2><p className="mt-4 max-w-lg leading-7 text-white/80">{t("Like the direction? We’ll discuss the design, content and features you need, then send a quote for finishing and launching your website.")}</p><p className="mt-5 text-sm text-white/80">{t("Your business details and chosen design are included. No need to start again.")}</p></div>
    {status === 'sent' ? <div role="status" className="rounded-2xl bg-white/10 p-6"><h3 className="text-2xl font-semibold">{t("Your quote request is in.")}</h3><p className="mt-3">{t("We’ll reply to ")}{email}{t(" about your website. You can still save your brochure below.")}</p><p className="mt-4 break-all text-xs text-white/70">{t("Reference: ")}{reference}</p></div> : <form onSubmit={submit} aria-label={t("Request a website quote")} aria-busy={status === 'sending'}>
      <fieldset disabled={status === 'sending'} className="space-y-4">
        <label className="block text-sm font-semibold" htmlFor="quote-email">{t("Your email")}<input id="quote-email" className="review-input" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder={t("you@yourbusiness.co.uk")} /></label>
        <label className="block text-sm font-semibold" htmlFor="quote-message">{t("Anything else? ")}<span className="font-normal">{t("(optional)")}</span><textarea id="quote-message" className="review-input" rows={3} maxLength={2000} value={message} onChange={event => setMessage(event.target.value)} placeholder={t("A feature you need, your timeline, or a question…")} /></label>
        {status === 'error' && <p role="alert" className="rounded-xl bg-white/10 p-3 text-sm">{t("We couldn’t confirm delivery. ")}{t(error)}{t(" Your details are still here.")}</p>}
        <button className="studio-primary w-full" disabled={status === 'sending'}>{t(status === 'sending' ? 'Sending your request…' : 'Request my free quote →')}</button>
        <p className="text-xs leading-5 text-white/75">{t("No obligation. We’ll use your email, message and business concept to respond to this enquiry. Your email won’t appear on your brochure.")}</p>
      </fieldset>
    </form>}
  </section>
}
