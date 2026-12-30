import LanguageSwitch from '../components/layout/LanguageSwitch'
import { useLanguage } from '../i18n/LanguageProvider'
import CallLink from '../components/ui/CallLink'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import '../styles/barber.css'

const base = '/preview/barber'
const photo = (name: string) => `/demos/barber/${name}.jpg`
const services = [
  { name: 'The Classic Cut', price: 24, time: 30, detail: 'A consultation, a considered cut, and a finish that feels like you.' },
  { name: 'Skin Fade', price: 28, time: 45, detail: 'Clean edges. A seamless blend. Time spent getting the details right.' },
  { name: 'Beard Shape-up', price: 16, time: 20, detail: 'A tidy shape, defined lines, and a little care for the beard.' },
  { name: 'Cut & Beard', price: 38, time: 60, detail: 'The full refresh. Your haircut and beard, brought together properly.' },
]
const gallery = [
  { image: 'cut', title: 'In the details.', alt: 'Scissors, clippers and grooming tools arranged on a wooden counter' },
  { image: 'detail', title: 'A little time for yourself.', alt: 'Barbering and grooming in a traditional shop' },
  { image: 'shop', title: 'Your next favourite chair.', alt: 'A barber carefully trimming a customer’s beard' },
]
function ServiceList() {
  const { t } = useLanguage();
  return <div className="barber-service-list">{services.map((service, index) => <Link key={service.name} to={`${base}/book?service=${index}`}><span className="barber-service-index">0{index + 1}</span><div><h3>{t(service.name)}</h3><p>{t(service.detail)}</p><small>{service.time}{t(" minutes")}</small></div><strong>£{t(service.price)}<span aria-hidden="true">↗</span></strong></Link>)}</div>
}
function Gallery() {
  const { t } = useLanguage();
  return <div className="barber-gallery">{gallery.map(item => <figure key={item.image}><img src={photo(item.image)} alt={t(item.alt)} loading="lazy" /><figcaption>{t(item.title)}</figcaption></figure>)}</div>
}
function BookingCta() {
  const { t } = useLanguage();
  return <section className="barber-book-cta barber-wrap"><p className="barber-eyebrow">{t("A FRESH CUT. A BETTER DAY.")}</p><div><h2>{t("There’s a chair")}<br /><em>{t("with your name on it.")}</em></h2><Link className="barber-button" to={`${base}/book`}>{t("Find your next cut ")}<span>↗</span></Link></div><p>{t("Try the booking experience. No real appointment is made.")}</p></section>
}
function Home() {
  const { t } = useLanguage();
  return <><section className="barber-hero"><div className="barber-hero-copy"><p className="barber-eyebrow">{t("GOOD CUTS. GOOD COMPANY.")}</p><h1>{t("Look sharp.")}<br />{t("Feel yourself.")}</h1><p>{t("A proper cut. An easy conversation.")}<br />{t("A little time that’s just for you.")}</p><Link className="barber-button" to={`${base}/book`}>{t("Take a seat ")}<span>↗</span></Link><Link className="barber-text-link" to={`${base}/services`}>{t("Cuts, beards & the good stuff")}</Link><div className="barber-hero-footer"><span>{t("CLASSIC CRAFT.")}</span><span>{t("YOUR OWN STYLE.")}</span></div></div><div className="barber-hero-photo"><img src={photo('shop')} alt={t("A barber carefully finishing a fresh haircut")} fetchPriority="high" /><span className="barber-seal">{t("THE GOOD")}<br /><b>{t("CUT")}</b><small>{t("BARBER CLUB")}</small></span><div>{t("Less rush. More attention.")}</div></div></section><div className="barber-marquee" aria-hidden="true"><span>{t("FRESH CUTS")}</span><i>✦</i><span>{t("CLEAN FADES")}</span><i>✦</i><span>{t("GOOD CONVERSATION")}</span><i>✦</i><span>{t("BEARD CARE")}</span></div>
    <section className="barber-services barber-wrap"><div><p className="barber-eyebrow">{t("KEEP IT SIMPLE. DO IT WELL.")}</p><h2>{t("Your usual.")}<br />{t("Or your")}<br /><em>{t("new usual.")}</em></h2><p>{t("From a tidy-up to a fresh start. Find your cut, see the price, and take it from there.")}</p><Link className="barber-text-link" to={`${base}/services`}>{t("Explore the services ↗")}</Link></div><ServiceList /></section>
    <section className="barber-story barber-wrap"><img src={photo('shop')} alt={t("A barber trimming a customer’s beard")} loading="lazy" /><div><p className="barber-eyebrow">{t("MORE THAN A QUICK TRIM")}</p><h2>{t("Come as you are.")}<br /><em>{t("Leave a little sharper.")}</em></h2><p>{t("Some things are worth taking your time over. A good conversation. The right shape. That final check in the mirror.")}</p><p>{t("That’s the feeling behind The Good Cut: a relaxed chair, a thoughtful approach, and a haircut that fits your everyday.")}</p><Link className="barber-text-link" to={`${base}/gallery`}>{t("Look around the shop ↗")}</Link></div></section>
    <section className="barber-work barber-wrap"><div className="barber-section-heading"><div><p className="barber-eyebrow">{t("THE LOOK. THE DETAILS. THE FEELING.")}</p><h2>{t("A closer look.")}</h2></div><Link className="barber-text-link" to={`${base}/gallery`}>{t("Visit the gallery ↗")}</Link></div><Gallery /><p className="barber-note">{t("Illustrative stock photography for this fictional barber shop. Your finished website would feature your own shop and work.")}</p></section><BookingCta /></>
}
function Booking() {
  const { t } = useLanguage();
  const location = useLocation()
  const requested = Number(new URLSearchParams(location.search).get('service') || 0)
  const [service, setService] = useState(Number.isInteger(requested) && requested >= 0 && requested < services.length ? requested : 0)
  const [barber, setBarber] = useState('Any available barber')
  const [day, setDay] = useState(0)
  const [slot, setSlot] = useState('')
  const [name, setName] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [done, setDone] = useState(false)
  const days = useRef(Array.from({ length: 5 }, (_, index) => { const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() + index + 1); return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) })).current
  const chosen = services[service]
  function submit(event: FormEvent) { event.preventDefault(); if (slot && agreed) setDone(true) }
  if (done) return <section className="barber-wrap barber-confirmation" role="status"><p className="barber-eyebrow">{t("NICE AND EASY.")}</p><h1>{t("Your demo")}<br /><em>{t("is complete.")}</em></h1><p>{name}{t(", you tried booking ")}{t(chosen.name.toLowerCase())}{t(" for ")}{t(days[day])}{t(" at ")}{slot}.</p><p><strong>{t("No appointment has been reserved and no payment has been taken.")}</strong></p><Link className="barber-button" to="/enquiry?design=barber">{t("I’d like this for my shop ↗")}</Link><button className="barber-text-link" onClick={() => { setDone(false); setSlot(''); setAgreed(false) }}>{t("Try another booking")}</button></section>
  return <section className="barber-wrap barber-booking"><p className="barber-eyebrow">{t("YOUR NEXT GOOD HAIR DAY")}</p><h1>{t("Make time")}<br /><em>{t("for yourself.")}</em></h1><p className="barber-note">{t("Try the booking demo. Times and barber preferences are examples, not live availability.")}</p><div className="barber-booking-grid"><form onSubmit={submit} aria-label={t("Try a barber booking")}><label htmlFor="barber-service">{t("1. What are we doing?")}<select id="barber-service" value={service} onChange={event => { setService(Number(event.target.value)); setSlot('') }}>{services.map((item, index) => <option value={index} key={item.name}>{t(item.name)} · £{t(item.price)} · {item.time}{t(" min")}</option>)}</select></label><label htmlFor="barber-preference">{t("2. A barber preference?")}<select id="barber-preference" value={barber} onChange={event => { setBarber(event.target.value); setSlot('') }}><option value={"Any available barber"}>{t("Any available barber")}</option><option value={"Classic cut specialist"}>{t("Classic cut specialist")}</option><option value={"Fade & beard specialist"}>{t("Fade & beard specialist")}</option></select></label><fieldset><legend>{t("3. Pick a day")}</legend><div className="barber-days">{days.map((date, index) => <label key={date} className={day === index ? 'selected' : ''}><input type="radio" name="day" checked={day === index} onChange={() => { setDay(index); setSlot('') }} />{t(date)}</label>)}</div></fieldset><fieldset><legend>{t("4. Find your time")}</legend><div className="barber-slots">{['09:30', '11:00', '12:30', '14:00', '15:30', '17:00'].map(time => <label key={time} className={slot === time ? 'selected' : ''}><input type="radio" name="time" value={time} required checked={slot === time} onChange={() => setSlot(time)} />{time}</label>)}</div></fieldset><label htmlFor="barber-name">{t("What should we call you? ")}<span>{t("(sample name is fine)")}</span><input id="barber-name" required pattern=".*\S.*" maxLength={80} autoComplete="off" placeholder={t("e.g. Alex")} value={name} onChange={event => setName(event.target.value)} /></label><label className="barber-checkbox"><input type="checkbox" required checked={agreed} onChange={event => setAgreed(event.target.checked)} /><span>{t("I understand this is a demo. No appointment will be booked.")}</span></label><button className="barber-button" type="submit">{t("Try this booking ")}<span>↗</span></button></form><aside className="barber-booking-summary"><p className="barber-eyebrow">{t("YOUR TIME IN THE CHAIR")}</p><h2>{t(chosen.name)}</h2><p>{t(chosen.detail)}</p><dl><div><dt>{t("Duration")}</dt><dd>{chosen.time}{t(" minutes")}</dd></div><div><dt>{t("Barber")}</dt><dd>{t(barber)}</dd></div><div><dt>{t("Day")}</dt><dd>{t(days[day])}</dd></div><div><dt>{t("Time")}</dt><dd>{t(slot || 'Choose a time')}</dd></div><div><dt>{t("Example price")}</dt><dd>£{t(chosen.price)}</dd></div></dl><p className="barber-note">{t("No card details. No charge. Your sample name stays in this page and is not sent to a server.")}</p></aside></div></section>
}
export default function BarberDemoPage() {
  const { t } = useLanguage();
  const location = useLocation()
  const originalTitle = useRef(document.title)
  const main = useRef<HTMLElement>(null)
  useEffect(() => { document.title = 'The Good Cut — Barber shop preview | Coffeenet'; window.scrollTo({ top: 0, behavior: 'instant' }); main.current?.focus({ preventScroll: true }) }, [location.pathname])
  useEffect(() => () => { document.title = originalTitle.current }, [])
  return <div className="barber-site"><a className="barber-skip" href="#barber-main">{t("Skip to content")}</a><div className="barber-demo-bar"><Link to="/#industries">{t("← Back to Coffeenet")}</Link><span>{t("Barber shop preview · Fictional shop & demo bookings")}</span><div className="demo-contact-actions"><LanguageSwitch /><Link className="preview-enquiry" to="/enquiry?design=barber">{t("Get a free quote ")}<span aria-hidden="true">↗</span></Link><CallLink /></div></div><header className="barber-header barber-wrap"><Link className="barber-logo" to={base} aria-label={t("The Good Cut home")}><small>{t("THE")}</small>{t("GOOD CUT")}<span>{t("BARBER CLUB")}</span></Link><nav aria-label={t("Barber navigation")}><NavLink end to={base}>{t("The shop")}</NavLink><NavLink to={`${base}/services`}>{t("Services")}</NavLink><NavLink to={`${base}/gallery`}>{t("The gallery")}</NavLink></nav><Link className="barber-button" to={`${base}/book`}>{t("Book a chair ↗")}</Link></header><main id="barber-main" ref={main} tabIndex={-1}><Routes><Route index element={<Home />} /><Route path="services" element={<section className="barber-wrap barber-services-page"><p className="barber-eyebrow">{t("THE MENU, WITHOUT THE MYSTERY")}</p><h1>{t("A good cut.")}<br /><em>{t("A clear price.")}</em></h1><p>{t("Choose your service to explore the demo booking. Prices are illustrative.")}</p><ServiceList /><BookingCta /></section>} /><Route path="gallery" element={<section className="barber-wrap barber-gallery-page"><p className="barber-eyebrow">{t("WELCOME TO THE CHAIR")}</p><h1>{t("Good looks.")}<br /><em>{t("Better details.")}</em></h1><Gallery /><p className="barber-note">{t("Stock photographs show the feel of this demonstration, not actual work by a trading Good Cut shop.")}</p><BookingCta /></section>} /><Route path="book" element={<Booking />} /><Route path="*" element={<section className="barber-wrap barber-confirmation"><h1>{t("A little off the top?")}</h1><Link className="barber-button" to={base}>{t("Back to the shop ↗")}</Link></section>} /></Routes></main><footer className="barber-footer"><div className="barber-wrap"><div><Link className="barber-logo" to={base}><small>{t("THE")}</small>{t("GOOD CUT")}<span>{t("BARBER CLUB")}</span></Link><p>{t("A good cut changes your day.")}</p></div><nav aria-label={t("Barber footer")}><Link to={`${base}/services`}>{t("Services & prices")}</Link><Link to={`${base}/gallery`}>{t("Look around")}</Link><Link to={`${base}/book`}>{t("Try a booking")}</Link></nav><div><Link className="barber-text-link" to="/enquiry?design=barber">{t("Make this website yours ↗")}</Link><p>{t("A fictional shop by ")}<Link to="/">{t("Coffeenet")}</Link>.<br />{t("Demo appointments only. No real bookings.")}</p><a href="/demos/barber/credits.txt">{t("Photography credits")}</a></div></div></footer></div>
}


