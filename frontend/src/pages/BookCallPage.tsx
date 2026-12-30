import { normaliseDigits, useLanguage } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import Container from '../components/ui/Container'
import { siteConfig } from '../config/site'
import { responseError } from '../features/studio/api'
import { callDate, callDay, callTime, type CallSlot } from '../features/booking/model'

export default function BookCallPage() {
  const { t } = useLanguage();
  const [slots, setSlots] = useState<CallSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [day, setDay] = useState('')
  const [slot, setSlot] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState<{ id: string; slot: string; minutes: number } | null>(null)
  const request = useRef({ signature: '', id: '' })
  const sending = useRef(false)
  const confirmation = useRef<HTMLHeadingElement>(null)
  async function load() {
    const response = await fetch('/api/call-slots', { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw await responseError(response)
    const data = await response.json()
    if (!Array.isArray(data.slots)) throw new Error('Available times could not be loaded.')
    setSlots(data.slots)
  }
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : 'Please try again.')).finally(() => setLoading(false)) }, [])
  useEffect(() => { if (confirmed) confirmation.current?.focus() }, [confirmed])
  async function submit(event: FormEvent) {
    event.preventDefault(); if (sending.current) return
    if (!slot || !slots.some(s => s.slot === slot)) { setError('Choose an available date and time.'); return }
    const payload = { name: name.trim(), email: email.trim(), phone: phone.trim(), slot, notes: notes.trim() }
    const signature = JSON.stringify(payload)
    if (signature !== request.current.signature) request.current = { signature, id: crypto.randomUUID() }
    sending.current = true; setBusy(true); setError('')
    try {
      const response = await fetch('/api/call-bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, requestId: request.current.id }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) { if (response.status === 409 || response.status === 400) { await load(); setSlot('') } throw await responseError(response) }
      const data = await response.json()
      if (data.ok !== true || !data.id || !data.slot) throw new Error('Booking was not confirmed. Please try again.')
      setConfirmed(data)
    } catch (e) { setError(e instanceof Error ? e.message : 'Booking was not confirmed. Please try again.') }
    finally { sending.current = false; setBusy(false) }
  }
  function calendar() {
    if (!confirmed) return
    const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    const start = new Date(confirmed.slot)
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coffeenet//Call booking//EN', 'BEGIN:VEVENT', `UID:${confirmed.id}@coffeenet.uk`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + confirmed.minutes * 60000))}`, `SUMMARY:${t('Call with Coffeenet')}`, `DESCRIPTION:${t('Coffeenet will call the telephone number you provided. For changes email info@coffeenet.uk.')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    // Calendar lines fold at 75 UTF-8 octets, without splitting Persian characters.
    const encoder = new TextEncoder()
    const folded = text.split('\r\n').map(line => {
      const rows: string[] = []; let row = '', length = 0
      for (const character of line) {
        const size = encoder.encode(character).length
        if (length + size > 75) { rows.push(row); row = ' '; length = 1 }
        row += character; length += size
      }
      rows.push(row)
      return rows.join('\r\n')
    }).join('\r\n')
    const url = URL.createObjectURL(new Blob([folded], { type: 'text/calendar' })); const a = document.createElement('a'); a.href = url; a.download = 'coffeenet-call.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const days = [...new Set(slots.map(s => callDay(s.slot)))]
  return <section className="py-12 sm:py-20"><Container><div className="mx-auto max-w-2xl"><p className="eyebrow text-brand-orange">{t("A conversation, at a time that suits you")}</p><h1 className="mt-4 text-4xl font-semibold tracking-tight">{t("Book a free business improvement conversation")}</h1><p className="mt-5 leading-7 text-brand-muted">{t("Tell us about the processes that take up your time or cost more than they should. We start by understanding your business and discussing practical next steps. This initial conversation is free, with no obligation. Choose a time below and we’ll call the number you provide. We can arrange a free initial workplace visit during the call. Any further work is agreed and priced separately.")}</p>
    <div className="card mt-8 p-6 sm:p-9">{confirmed ? <div><p className="eyebrow text-brand-orange">{t("Booking confirmed")}</p><h2 ref={confirmation} tabIndex={-1} className="mt-4 text-3xl font-semibold">{t("Your call is booked.")}</h2><p className="mt-5 text-lg font-semibold">{t(callDate(confirmed.slot))}<br />{t(callTime(confirmed.slot))}{t(" UK time · ")}{confirmed.minutes}{t(" minutes")}</p><p className="mt-4 leading-7 text-brand-muted">{t("We’ll call ")}{phone.trim()}{t(". Your booking is saved in our private inbox. No confirmation email is sent, so save these details or add the call to your calendar.")}</p><div className="mt-6 flex flex-wrap gap-3"><button className="studio-primary" onClick={calendar}>{t("Add to my calendar")}</button><Link className="studio-secondary" to="/">{t("Back to Coffeenet")}</Link></div><p className="mt-5 text-sm">{t("Need to change or cancel? Email ")}<a className="underline" href={siteConfig.emailHref}>{siteConfig.email}</a>.</p><p className="mt-4 break-all text-xs text-brand-muted">{t("Booking reference: ")}{confirmed.id}</p></div> : loading ? <p role="status">{t("Loading available times…")}</p> : <>
      {error && <p role="alert" className="mb-5 rounded-xl bg-brand-orange-soft p-4 text-sm text-brand-orange-dark">{t(error)}</p>}
      {!slots.length ? <div><h2 className="text-xl font-semibold">{t("No available times right now")}</h2><p className="mt-3 leading-7 text-brand-muted">{t("Email ")}<a className="underline" href={siteConfig.emailHref}>{siteConfig.email}</a>{t(" and we’ll arrange a time with you.")}</p><button className="studio-secondary mt-5" onClick={() => { setLoading(true); setError(''); void load().catch(e => setError(e.message)).finally(() => setLoading(false)) }}>{t("Check again")}</button></div> : <form onSubmit={submit} aria-busy={busy}><fieldset disabled={busy}><legend className="sr-only">{t("Call booking details")}</legend><div className="space-y-5"><label className="studio-label" htmlFor="booking-date">{t("Choose a date (UK time)")}<select id="booking-date" className="review-input" required value={day} onChange={e => { setDay(e.target.value); setSlot('') }}><option value="">{t("Select a date")}</option>{days.map(day => <option key={day} value={day}>{t(callDate(slots.find(s => callDay(s.slot) === day)!.slot))}</option>)}</select></label>
        {day && <div><p className="studio-label">{t("Choose a start time")}</p><div className="mt-3 flex flex-wrap gap-3" role="group" aria-label={t("Available call times")}>{slots.filter(s => callDay(s.slot) === day).map(s => <button key={s.slot} type="button" aria-pressed={slot === s.slot} className={slot === s.slot ? 'studio-primary' : 'studio-secondary'} onClick={() => setSlot(s.slot)}>{t(callTime(s.slot))} · {s.minutes}{t(" min")}</button>)}</div></div>}
        <label className="studio-label" htmlFor="booking-name">{t("Your name")}<input id="booking-name" className="review-input" required pattern=".*\S.*" maxLength={80} autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></label><label className="studio-label" htmlFor="booking-email">{t("Email address")}<input id="booking-email" className="review-input" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label><label className="studio-label" htmlFor="booking-phone">{t("Telephone number")}<input id="booking-phone" className="review-input" type="tel" required pattern="[+0-9 ().\-]{7,40}" maxLength={40} autoComplete="tel" value={phone} onChange={e => setPhone(normaliseDigits(e.target.value))} /><span className="text-xs font-normal text-brand-muted">{t("The number we should call at your chosen time.")}</span></label><label className="studio-label" htmlFor="booking-notes">{t("What would you like to discuss? (optional)")}<textarea id="booking-notes" className="review-input" rows={3} maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} /></label>
        <p className="text-xs leading-6 text-brand-muted">{t("* Your booking is confirmed when the confirmation screen appears. We use your details to arrange and make the call. ")}<Link className="underline" to="/privacy">{t("Privacy policy")}</Link></p><button className="studio-primary w-full" disabled={busy || !slot}>{t(busy ? 'Confirming your booking…' : 'Confirm my free call →')}</button></div></fieldset></form>}
    </>}</div>
  </div></Container></section>
}
