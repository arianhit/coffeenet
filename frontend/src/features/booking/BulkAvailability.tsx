import { useLanguage } from '../../i18n/LanguageProvider'
import { useState, type FormEvent } from 'react'

const weekdays = [{ day: 1, label: 'Mon' }, { day: 2, label: 'Tue' }, { day: 3, label: 'Wed' }, { day: 4, label: 'Thu' }, { day: 5, label: 'Fri' }, { day: 6, label: 'Sat' }, { day: 0, label: 'Sun' }]
export default function BulkAvailability({ busy, onSave }: { busy: boolean; onSave: (body: { dates: string[]; times: string[]; minutes: number }) => void }) {
  const { t } = useLanguage();
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [days, setDays] = useState([1, 2, 3, 4, 5])
  const [extraDate, setExtraDate] = useState('')
  const [extraDates, setExtraDates] = useState<string[]>([])
  const [time, setTime] = useState('')
  const [times, setTimes] = useState<string[]>([])
  const [minutes, setMinutes] = useState(30)
  const [rangeStart, setRangeStart] = useState('09:00')
  const [rangeEnd, setRangeEnd] = useState('17:00')
  const [error, setError] = useState('')
  const dates = new Set(extraDates)
  const rangeTooLong = !!from && !!to && (new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86400000 > 180
  if (from && to && from <= to && !rangeTooLong) {
    const start = new Date(`${from}T00:00:00Z`), end = new Date(`${to}T00:00:00Z`)
    for (let i = 0; i <= 180 && start <= end; i++, start.setUTCDate(start.getUTCDate() + 1)) if (days.includes(start.getUTCDay())) dates.add(start.toISOString().slice(0, 10))
  }
  const selectedDates = [...dates].sort()
  const count = selectedDates.length * times.length
  function generateTimes() {
    const value = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    const start = value(rangeStart), end = value(rangeEnd)
    if (!rangeStart || !rangeEnd || end <= start || end - start < minutes) { setError('Choose a time range long enough for at least one call.'); return }
    const next: string[] = []
    for (let n = start; n + minutes <= end; n += minutes) next.push(`${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`)
    setTimes(next); setError('')
  }
  function submit(event: FormEvent) {
    event.preventDefault(); setError('')
    if (!selectedDates.length || !times.length) { setError('Choose at least one date and one start time.'); return }
    if (rangeTooLong) { setError('Choose a date range no longer than six months.'); return }
    if ((from && !to) || (!from && to) || (from && to && from > to)) { setError('Complete the date range, with the end on or after the start.'); return }
    if (count > 200) { setError('Choose up to 200 slots at a time. Reduce the date range or number of times.'); return }
    onSave({ dates: selectedDates, times, minutes })
  }
  return <form onSubmit={submit} className="mt-5 space-y-6"><fieldset disabled={busy} className="space-y-6"><legend className="sr-only">{t("Add several available call times")}</legend>
    <div><h3 className="text-lg font-semibold">{t("1. Choose your dates")}</h3><p className="mt-2 text-sm text-brand-muted">{t("Select a date range and weekdays, or add individual dates below.")}</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="studio-label" htmlFor="bulk-from">{t("From date")}<input id="bulk-from" type="date" className="review-input" value={from} onChange={e => { setFrom(e.target.value); if (!to) setTo(e.target.value) }} /></label><label className="studio-label" htmlFor="bulk-to">{t("To date")}<input id="bulk-to" type="date" className="review-input" min={from || undefined} value={to} onChange={e => setTo(e.target.value)} /></label></div><div className="mt-4 flex flex-wrap gap-3" role="group" aria-label={t("Days of the week")}>{weekdays.map(({ day, label }) => <label key={day} className="flex min-h-11 items-center gap-2 rounded-lg border border-brand-navy/15 px-3 text-sm"><input type="checkbox" checked={days.includes(day)} onChange={() => setDays(current => current.includes(day) ? current.filter(d => d !== day) : [...current, day])} />{t(label)}</label>)}</div>
    <div className="mt-4 flex flex-wrap items-end gap-3"><label className="studio-label flex-1" htmlFor="bulk-extra-date">{t("Add a specific date")}<input id="bulk-extra-date" type="date" className="review-input" value={extraDate} onChange={e => setExtraDate(e.target.value)} /></label><button type="button" className="studio-secondary" disabled={!extraDate} onClick={() => { setExtraDates(current => [...new Set([...current, extraDate])]); setExtraDate('') }}>{t("Add date")}</button></div><div className="mt-3 flex flex-wrap gap-2">{extraDates.map(date => <button key={date} type="button" className="studio-secondary" onClick={() => setExtraDates(current => current.filter(d => d !== date))} aria-label={t(`Remove specific date ${date}`)}>{t(date)} ×</button>)}</div></div>
    <div><h3 className="text-lg font-semibold">{t("2. Choose the times for every selected date")}</h3><p className="mt-2 text-sm text-brand-muted">{t("All times are UK time. Each selected start time will be added to every selected date.")}</p><label className="studio-label mt-4" htmlFor="bulk-duration">{t("Call length")}<select id="bulk-duration" className="review-input" value={minutes} onChange={e => { setMinutes(Number(e.target.value)); setTimes([]) }}>{[15, 20, 30, 45, 60, 90, 120].map(n => <option key={n} value={n}>{n}{t(" minutes")}</option>)}</select></label>
    <div className="mt-4 grid items-end gap-3 sm:grid-cols-3"><label className="studio-label" htmlFor="bulk-start">{t("Available from")}<input id="bulk-start" type="time" className="review-input" value={rangeStart} onChange={e => setRangeStart(e.target.value)} /></label><label className="studio-label" htmlFor="bulk-end">{t("Available until")}<input id="bulk-end" type="time" className="review-input" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} /></label><button type="button" className="studio-secondary" onClick={generateTimes}>{t("Fill this time range")}</button></div><p className="mt-2 text-xs leading-6 text-brand-muted">{t("Creates consecutive calls that finish by the end time. This replaces the selected times below; remove any times you want to keep free.")}</p>
    <div className="mt-4 flex flex-wrap items-end gap-3"><label className="studio-label flex-1" htmlFor="bulk-time">{t("Or add a specific start time")}<input id="bulk-time" type="time" className="review-input" value={time} onChange={e => setTime(e.target.value)} /></label><button type="button" className="studio-secondary" disabled={!time} onClick={() => { setTimes(current => [...new Set([...current, time])].sort()); setTime('') }}>{t("Add time")}</button></div><div className="mt-4 flex flex-wrap gap-2">{times.map(time => <button type="button" key={time} className="studio-secondary" onClick={() => setTimes(current => current.filter(t => t !== time))} aria-label={t(`Remove start time ${time}`)}>{time} ×</button>)}</div></div>
    <div className="rounded-xl bg-brand-soft p-5"><h3 className="font-semibold">{selectedDates.length}{t(" dates × ")}{times.length}{t(" times = ")}{count}{t(" call slots")}</h3><p className="mt-2 text-sm leading-6 text-brand-muted">{t("Each call lasts ")}{minutes}{t(" minutes. Existing identical slots are kept; overlapping times are rejected without adding any new slots.")}</p>{selectedDates.length > 0 && <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">{t("Review selected dates")}</summary><p className="mt-3 break-words leading-7">{selectedDates.join(', ')}</p></details>}</div>
    {rangeTooLong && <p role="alert" className="text-sm text-brand-orange">{t("Choose a date range no longer than six months.")}</p>}{error && <p role="alert" className="text-sm text-brand-orange">{t(error)}</p>}<button className="studio-primary" disabled={busy || !count || count > 200 || rangeTooLong}>{t(busy ? 'Saving times…' : `Add ${count} available slots`)}</button>
  </fieldset></form>
}
