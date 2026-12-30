import { useLanguage } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import Container from '../components/ui/Container'
import BusinessPreview from '../features/studio/BusinessPreview'
import { downloadBrochure, responseError } from '../features/studio/api'
import type { Business } from '../features/studio/model'
import ChangePassword from '../components/ChangePassword'
import AvailabilityManager from '../features/booking/AvailabilityManager'
import CallBookingCard from '../features/booking/CallBookingCard'
import BusinessEnquiryDetails from '../features/enquiry/BusinessEnquiryDetails'

type Quote = { id: string; createdAt: string; status: 'new' | 'contacted' | 'closed'; email: string; message: string; business: Business; template: string }

export default function QuoteInboxPage() {
  const { t, language } = useLanguage();
  const [key, setKey] = useState('')
  const [username, setUsername] = useState('hit')
  const [changePassword, setChangePassword] = useState(false)
  const [availability, setAvailability] = useState(false)
  const [notice, setNotice] = useState('')
  const csrf = useRef('')
  const [authenticated, setAuthenticated] = useState(false)
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [offset, setOffset] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'new' | 'contacted' | 'closed'>('all')
  const visible = quotes.filter(quote => (filter === 'all' || quote.status === filter) && [quote.business.name, quote.business.industry, quote.business.location, quote.business.offer, quote.business.contact, quote.email, quote.message].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
  const active = visible.filter(quote => quote.status !== 'closed')
  const closed = visible.filter(quote => quote.status === 'closed')
  useEffect(() => { const previous = document.title; document.title = 'Owner inbox | Coffeenet'; return () => { document.title = previous } }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const generation = useRef(0)
  useEffect(() => { void session().then(active => { if (active) void load(0) }).catch(() => setError('Couldn’t reach the login service. Please try again.')) }, [])

  async function session() {
    const response = await fetch('/api/auth/session', { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw new Error('Couldn’t reach the login service.')
    const data = await response.json()
    csrf.current = data.csrfToken
    return data.authenticated === true
  }

  async function load(nextOffset: number) {
    const current = generation.current
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/admin/quotes?offset=${nextOffset}`, { signal: AbortSignal.timeout(15000) })
      if (response.status === 401) { setAuthenticated(false); setQuotes([]); throw new Error('Please sign in to access the inbox.') }
      if (!response.ok) throw await responseError(response)
      const data = await response.json()
      if (!Array.isArray(data)) throw new Error('The inbox service is unavailable.')
      if (current !== generation.current) return
      setQuotes(data); setOffset(nextOffset); setAuthenticated(true)
    } catch (error) { if (current === generation.current) setError(error instanceof Error ? error.message : 'Couldn’t open the inbox.') }
    finally { if (current === generation.current) setBusy(false) }
  }

  async function update(quote: Quote, status: Quote['status']) {
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/admin/quotes/${quote.id}`, { method: 'PATCH', headers: { 'X-CSRF-TOKEN': csrf.current, 'Content-Type': 'application/json' }, body: JSON.stringify({ status }), signal: AbortSignal.timeout(15000) })
      if (response.status === 401) { setAuthenticated(false); setQuotes([]); throw new Error('Your session expired. Please sign in again.') }
      if (!response.ok) throw await responseError(response)
      setQuotes(current => current.map(item => item.id === quote.id ? { ...item, status } : item))
    } catch (error) { setError(error instanceof Error ? error.message : 'Couldn’t update the request.') }
    finally { setBusy(false) }
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      await session()
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf.current }, body: JSON.stringify({ username, password: key }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw new Error(response.status === 429 ? 'Too many attempts. Please try again in five minutes.' : 'The username or password wasn’t accepted.')
      setKey(''); setNotice(''); await session(); await load(0)
    } catch (error) { setError(error instanceof Error ? error.message : 'Couldn’t sign in.') }
    finally { setBusy(false) }
  }

  async function logout() {
    setBusy(true); setError('')
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST', headers: { 'X-CSRF-TOKEN': csrf.current }, signal: AbortSignal.timeout(15000) })
      if (!response.ok && response.status !== 401) throw new Error('Couldn’t sign out. Please try again.')
      generation.current++; setKey(''); setQuotes([]); setAuthenticated(false); await session()
    } catch (error) { setError(error instanceof Error ? error.message : 'Couldn’t sign out.') }
    finally { setBusy(false) }
  }

  function renderQuote(quote: Quote) { if (quote.template === 'call-booking') return <CallBookingCard key={quote.id} quote={quote} busy={busy} onStatus={status => void update(quote, status)} />; return <article key={quote.id} className="card p-6 sm:p-8"><div className="flex flex-wrap items-start justify-between gap-5"><div><h2 className="break-words text-xl font-semibold">{quote.business.name}</h2>{quote.template === 'call-booking' && <p className="mt-2 inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold">{t("Confirmed call booking")}</p>}<p className="mt-1 text-sm text-brand-muted">{t(new Date(quote.createdAt).toLocaleString())}</p>{quote.email && <a className="mt-3 block break-all font-semibold text-brand-orange underline" href={`mailto:${encodeURIComponent(quote.email)}`}>{quote.email}</a>}{quote.template === 'free-review' && <><p className="mt-3 text-sm font-semibold">{t("Free website review")}</p>{quote.business.contact && <a className="mt-2 block font-semibold text-brand-orange underline" href={`tel:${quote.business.contact.replace(/[^+\d]/g, '')}`}>{quote.business.contact}</a>}</>}</div><label className="studio-label" htmlFor={`status-${quote.id}`}>{t("Request status")}<select id={`status-${quote.id}`} className="review-input" value={quote.status} disabled={busy} onChange={event => void update(quote, event.target.value as Quote['status'])}><option value="new">{t("New")}</option><option value="contacted">{t("Contacted")}</option><option value="closed">{t("Closed")}</option></select></label></div>{quote.template !== 'free-review' && quote.business.contact && <p className="mt-4 whitespace-pre-wrap text-sm leading-7">{quote.business.contact.split('\n').map(line => line.replace(/^(Contact name|Telephone): /, (_, label: string) => `${t(label)}: `)).join('\n')}</p>}{quote.template === 'general-enquiry' && <BusinessEnquiryDetails business={quote.business} />}{quote.business.services && <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{t("Requested services / features: ")}{quote.template === 'business-one-page-v1' ? quote.business.services : t(quote.business.services)}</p>}<p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7">{quote.message || t('No additional message.')}</p><p className="mt-3 break-all text-xs text-brand-muted">{t("Reference: ")}{quote.id}</p><details className="mt-6"><summary className="cursor-pointer font-semibold">{t(quote.template === 'general-enquiry' ? 'View business details' : 'View business details & chosen design')}</summary><div className="mt-5"><>{['painting-v1', 'coffee-v1', 'salon-v1', 'garage-v1', 'construction-v1', 'restaurant-v1', 'barber-v1'].includes(quote.template) ? <div className="rounded-xl bg-brand-soft p-6"><h3 className="font-semibold">{t(quote.template === 'painting-v1' ? 'MT decoration — painting and decorating application' : quote.template === 'coffee-v1' ? 'The Daily Fold — coffee shop showcase' : quote.template === 'salon-v1' ? 'Bloom & Ritual — beauty salon showcase' : quote.template === 'garage-v1' ? 'Northline Auto — garage showcase' : quote.template === 'barber-v1' ? 'The Good Cut — barber shop showcase' : quote.template === 'restaurant-v1' ? 'Anglo Saxon — restaurant showcase' : 'Form & Field — construction showcase')}</h3><p className="mt-2 text-sm">{t("This customer chose a complete industry showcase.")}</p><Link className="studio-secondary mt-4" reloadDocument={quote.template === 'painting-v1'} to={quote.template === 'painting-v1' ? '/painting' : quote.template === 'coffee-v1' ? '/preview/coffee' : quote.template === 'salon-v1' ? '/preview/salon' : quote.template === 'garage-v1' ? '/preview/garage' : quote.template === 'barber-v1' ? '/preview/barber' : quote.template === 'restaurant-v1' ? 'https://anglosaxon.net/' : '/preview/construction'}>{t("Open their chosen website ↗")}</Link></div> : <>{['general-enquiry', 'free-review', 'call-booking'].includes(quote.template) ? <div className="rounded-xl bg-brand-soft p-6"><h3 className="font-semibold">{t(quote.template === 'call-booking' ? 'Confirmed call booking' : quote.template === 'free-review' ? 'Free website review request' : 'General enquiry')}</h3><p className="mt-2 text-sm">{t("Read the request details above for the customer’s needs and any booked call time.")}</p></div> : <BusinessPreview business={quote.business} />}</>}</><button hidden={['painting-v1', 'coffee-v1', 'salon-v1', 'garage-v1', 'construction-v1', 'restaurant-v1', 'barber-v1', 'general-enquiry', 'free-review', 'call-booking'].includes(quote.template)} className="studio-secondary mt-4" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { await downloadBrochure(quote.business, language) } catch (error) { setError(error instanceof Error ? error.message : 'Download failed.') } finally { setBusy(false) } }}>{t("Download business brochure")}</button></div></details></article> }

  return <section className="py-12"><Container>
    {notice && <p role="status" className="mb-6 rounded-xl bg-brand-soft p-4">{t(notice)}</p>}
    {authenticated && <div className="mb-6"><a href="/painting/admin" className="studio-primary mb-4 mr-3">{t("Manage MT decoration ↗")}</a><button className="studio-secondary" disabled={busy} onClick={() => setChangePassword(current => !current)}>{t(changePassword ? 'Cancel password change' : 'Change password')}</button>{changePassword && <ChangePassword csrfToken={csrf.current} onChanged={() => { generation.current++; setChangePassword(false); setKey(''); setQuotes([]); setAuthenticated(false); setNotice('Your password has been changed. Sign in with your new password.'); void session() }} />}</div>}
    <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow text-brand-orange">{t("Coffeenet · Private")}</p><h1 className="mt-3 text-3xl font-semibold">{t("Enquiry inbox")}</h1></div>{authenticated && <div className="flex gap-3"><button className="studio-secondary" disabled={busy} onClick={() => void load(0)}>{t("Refresh")}</button><button className="studio-secondary" disabled={busy} onClick={() => void logout()}>{t("Sign out")}</button></div>}</div>
    {!authenticated ? <form onSubmit={login} className="card mt-8 max-w-md p-6"><p className="eyebrow text-brand-orange">{t("Owner sign in")}</p><h2 className="mt-3 mb-6 text-2xl">{t("Welcome back.")}</h2><label className="studio-label" htmlFor="inbox-username">{t("Username")}<input id="inbox-username" autoComplete="username" required maxLength={100} className="review-input mb-5" value={username} onChange={event => setUsername(event.target.value)} /></label><label className="studio-label" htmlFor="inbox-key">{t("Password")}<input id="inbox-key" type="password" autoComplete="current-password" maxLength={512} required className="review-input" value={key} onChange={event => setKey(event.target.value)} /></label><p className="mt-3 text-xs leading-5 text-brand-muted">{t("Sign in with your owner account. Your private session expires after 30 minutes.")}</p><button className="studio-primary mt-5" disabled={busy}>{t(busy ? 'Opening…' : 'Open inbox')}</button></form> : <>
      <div className="mt-6"><button className="studio-secondary" disabled={busy} onClick={() => setAvailability(current => !current)}>{t(availability ? 'Hide available call times' : 'Manage available call times')}</button>{availability && <AvailabilityManager csrfToken={csrf.current} />}</div><p className="mt-5 text-sm text-brand-muted">{t("Follow up new enquiries, track conversations and keep completed work in the closed section. Newest requests appear first within each group.")}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">{(['new', 'contacted', 'closed'] as const).map(status => <button key={status} type="button" className="rounded-xl border border-brand-navy/15 bg-white p-5 text-left" aria-pressed={filter === status} onClick={() => setFilter(current => current === status ? 'all' : status)}><span className="block text-sm capitalize text-brand-muted">{t(status)}{t(" on this page")}</span><strong className="mt-1 block text-3xl text-brand-navy">{quotes.filter(q => q.status === status).length}</strong></button>)}</div>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row"><label className="studio-label flex-1" htmlFor="inbox-search">{t("Search this page")}<input id="inbox-search" type="search" className="review-input" value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Business, industry, location, contact or message")} /></label><label className="studio-label" htmlFor="inbox-filter">{t("Status")}<select id="inbox-filter" className="review-input" value={filter} onChange={event => setFilter(event.target.value as typeof filter)}><option value="all">{t("All enquiries")}</option><option value="new">{t("New")}</option><option value="contacted">{t("Contacted")}</option><option value="closed">{t("Closed")}</option></select></label></div>
      {!quotes.length && <p role="status" className="card mt-8 p-8">{t("No enquiries on this page yet.")}</p>}
      <div className="mt-6 space-y-5">{active.map(renderQuote)}</div>
      {closed.length > 0 && <details key={filter} className="mt-6 rounded-2xl border border-brand-navy/15 bg-brand-soft p-5"><summary className="cursor-pointer text-lg font-semibold">{t("Closed enquiries (")}{closed.length}) <span className="ml-2 text-sm font-normal text-brand-muted">{t("Expand to review or reopen")}</span></summary><div className="mt-5 space-y-5">{closed.map(renderQuote)}</div></details>}
      {quotes.length > 0 && !visible.length && <p role="status" className="mt-6 rounded-xl bg-brand-soft p-5">{t("No enquiries match on this page. Try another search, status or page.")}</p>}
      <div className="mt-6 flex items-center gap-4"><button className="studio-secondary" disabled={busy || offset === 0} onClick={() => void load(Math.max(0, offset - 25))}>{t("Previous")}</button><span className="text-sm">{t("Page ")}{offset / 25 + 1} · {quotes.length}{t(" enquiries")}</span><button className="studio-secondary" disabled={busy || quotes.length < 25} onClick={() => void load(offset + 25)}>{t("Next")}</button></div>
    </>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-brand-orange-soft p-4 text-sm text-brand-orange-dark">{t(error)}</p>}
  </Container></section>
}


