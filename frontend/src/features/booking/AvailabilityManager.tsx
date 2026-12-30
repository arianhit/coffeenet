import { useLanguage } from '../../i18n/LanguageProvider'
import { useEffect, useState, type FormEvent } from 'react'
import { responseError } from '../studio/api'
import { callDate, callTime, type CallSlot } from './model'
import BulkAvailability from './BulkAvailability'

export default function AvailabilityManager({ csrfToken }: { csrfToken: string }) {
  const { t } = useLanguage();
  const [slots, setSlots] = useState<CallSlot[]>([])
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [bulk, setBulk] = useState(true)
  async function load() {
    const response = await fetch('/api/admin/call-slots', { signal: AbortSignal.timeout(15000) })
    if (response.status === 404) throw new Error('The booking backend needs updating. Deploy the full website package, including the API.')
    if (response.status === 401) throw new Error('Your session expired. Sign out and sign in again.')
    if (!response.ok) throw await responseError(response)
    const data = await response.json()
    if (!Array.isArray(data)) throw new Error('Could not load available times.')
    setSlots(data)
  }
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : 'Could not load available times.')) }, [])
  async function change(method: 'POST' | 'DELETE', body: object, batch = false) {
    setBusy(true); setError(''); setNotice('')
    try {
      const response = await fetch(batch ? '/api/admin/call-slots/bulk' : '/api/admin/call-slots', { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrfToken }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) })
      if (response.status === 404) throw new Error('The booking backend needs updating. Deploy the full website package, including the API.')
      if (response.status === 401) throw new Error('Your session expired. Sign out and sign in again.')
      if (!response.ok) throw await responseError(response)
      const result = await response.json()
      await load(); setNotice(batch ? `${result.added} times added. ${result.skipped} identical existing times kept. Customers can book the available slots now.` : method === 'POST' ? 'Time added. Customers can now book this call.' : 'Unbooked time removed.')
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not update availability.') }
    finally { setBusy(false) }
  }
  function add(event: FormEvent) { event.preventDefault(); if (!busy) void change('POST', { date, time, minutes }) }
  return <section className="card mt-6 p-6" aria-labelledby="availability-title"><h2 id="availability-title" className="text-2xl font-semibold">{t("Available call times")}</h2><p className="mt-3 text-sm leading-6 text-brand-muted">{t("Add several dates and times together, or add a single call. All times use UK time (GMT/BST). Bookings are confirmed automatically and saved in this inbox. Overlapping slots are blocked.")}</p>
    <div className="mt-5 flex flex-wrap gap-3" role="group" aria-label={t("Availability entry mode")}><button type="button" className={bulk ? 'studio-primary' : 'studio-secondary'} aria-pressed={bulk} disabled={busy} onClick={() => setBulk(true)}>{t("Add multiple dates & times")}</button><button type="button" className={!bulk ? 'studio-primary' : 'studio-secondary'} aria-pressed={!bulk} disabled={busy} onClick={() => setBulk(false)}>{t("Add one time")}</button></div>
    {bulk ? <BulkAvailability busy={busy} onSave={body => void change('POST', body, true)} /> : <form onSubmit={add} className="mt-5 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4"><label className="studio-label" htmlFor="call-date">{t("Date")}<input id="call-date" type="date" required className="review-input" value={date} onChange={e => setDate(e.target.value)} /></label><label className="studio-label" htmlFor="call-time">{t("Start time (UK)")}<input id="call-time" type="time" required className="review-input" value={time} onChange={e => setTime(e.target.value)} /></label><label className="studio-label" htmlFor="call-duration">{t("Call length")}<select id="call-duration" className="review-input" value={minutes} onChange={e => setMinutes(Number(e.target.value))}>{[15, 20, 30, 45, 60, 90, 120].map(n => <option key={n} value={n}>{n}{t(" minutes")}</option>)}</select></label><button className="studio-primary" disabled={busy}>{t(busy ? 'Saving…' : 'Add available time')}</button></form>}
    {error && <p role="alert" className="mt-4 text-sm text-brand-orange">{t(error)}</p>}{notice && <p role="status" className="mt-4 text-sm">{t(notice)}</p>}
    <div className="mt-6 space-y-3">{slots.map(slot => <div key={slot.slot} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-navy/15 p-4"><div><strong>{t(callDate(slot.slot))}</strong><p className="mt-1 text-sm text-brand-muted">{t(callTime(slot.slot))}{t(" UK time · ")}{slot.minutes}{t(" minutes · ")}{t(slot.booked ? 'Booked' : 'Available')}</p></div>{!slot.booked && <button type="button" className="studio-secondary" disabled={busy} onClick={() => void change('DELETE', { slot: slot.slot })}>{t("Remove")}</button>}</div>)}</div>
    {!slots.length && <p className="mt-5 text-sm text-brand-muted">{t("No upcoming times yet. Add a time above to open bookings.")}</p>}<p className="mt-4 text-xs leading-6 text-brand-muted">{t("Booked times remain reserved even when their enquiry is marked closed. For cancellations or changes, contact the customer directly. The system does not send customer confirmation emails.")}</p>
  </section>
}
