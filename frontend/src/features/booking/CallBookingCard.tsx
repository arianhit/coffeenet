import { useLanguage } from '../../i18n/LanguageProvider'
import { callDate, callTime } from './model'

type Booking = { id: string; createdAt: string; email: string; message: string; status: 'new' | 'contacted' | 'closed'; business: { name: string; contact: string } }
export default function CallBookingCard({ quote, busy, onStatus }: { quote: Booking; busy: boolean; onStatus: (status: Booking['status']) => void }) {
  const { t } = useLanguage();
  const field = (label: string) => quote.message.split('\n').find(line => line.startsWith(`${label}:`))?.slice(label.length + 1).trim() ?? ''
  const utc = field('UTC start')
  const validDate = utc && !Number.isNaN(new Date(utc).getTime())
  const phone = field('Telephone') || quote.business.contact.split('\n').find(line => line.startsWith('Telephone:'))?.slice(10).trim() || ''
  const contact = field('Contact') || quote.business.name
  const notesStart = quote.message.indexOf('\nNotes:')
  const notes = notesStart >= 0 ? quote.message.slice(notesStart + 7).trim() : ''
  const received = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(quote.createdAt))
  return <article className="card overflow-hidden p-6 sm:p-8" aria-label={t(`Call booking for ${contact}`)}>
    <div className="flex flex-wrap items-start justify-between gap-6"><div><p className="eyebrow text-brand-orange">{t("Confirmed call")}</p><h2 className="mt-3 break-words text-2xl font-semibold">{contact}</h2><p className="mt-2 text-xs text-brand-muted">{t("Received ")}{t(received)}{t(" · UK time")}</p></div><div className="max-w-xs"><label className="studio-label" htmlFor={`status-${quote.id}`}>{t("Follow-up status")}<select id={`status-${quote.id}`} className="review-input" value={quote.status} disabled={busy} onChange={e => onStatus(e.target.value as Booking['status'])}><option value="new">{t("To follow up")}</option><option value="contacted">{t("Customer contacted")}</option><option value="closed">{t("Closed")}</option></select></label><p className="mt-2 text-xs leading-5 text-brand-muted">{t("The call is booked. This tracks your follow-up, not the reservation.")}</p></div></div>
    <div className="mt-6 rounded-2xl border border-brand-navy/10 bg-brand-soft p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">{t("Scheduled call")}</p><p className="mt-3 text-xl font-semibold">{t(validDate ? callDate(utc) : field('When') || 'Date unavailable — check booking details')}</p><div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2"><strong className="text-3xl text-brand-navy">{t(validDate ? `${callTime(utc)} UK time` : 'Time unavailable')}</strong>{field('Duration') && <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold">{field('Duration')}</span>}</div><p className="mt-4 text-sm text-brand-muted">{t("Call the customer on the number below at the scheduled time.")}</p></div>
    <div className="mt-6 grid gap-5 sm:grid-cols-2"><div><p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">{t("Telephone")}</p>{phone ? <a className="mt-2 inline-flex min-h-11 items-center break-all text-lg font-semibold text-brand-orange underline underline-offset-4" href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a> : <p className="mt-2 text-sm">{t("No telephone number supplied")}</p>}</div><div><p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">{t("Email")}</p><a className="mt-2 inline-flex min-h-11 items-center break-all font-semibold text-brand-orange underline underline-offset-4" href={`mailto:${encodeURIComponent(quote.email)}`}>{quote.email}</a></div></div>
    <section className="mt-6 border-t border-brand-navy/10 pt-5"><h3 className="font-semibold">{t("What they’d like to discuss")}</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-brand-muted">{t(notes || 'No discussion notes supplied.')}</p></section>
    <details className="mt-5 border-t border-brand-navy/10 pt-4"><summary className="cursor-pointer text-sm font-semibold text-brand-muted">{t("Booking reference")}</summary><p className="mt-3 break-all text-xs text-brand-muted">{quote.id}</p></details>
  </article>
}
