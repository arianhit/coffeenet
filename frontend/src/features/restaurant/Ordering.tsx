import { useLanguage } from '../../i18n/LanguageProvider'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { menu, money, linePrice, restaurantBase as base, totals, type BasketLine, type Fulfilment } from './menu'

export type OrderProps = { lines: BasketLine[]; change: (key: string, quantity: number) => void; method: Fulfilment; setMethod: (method: Fulfilment) => void; coupon: boolean; setCoupon: (active: boolean) => void }
export function MethodPicker({ method, setMethod }: Pick<OrderProps, 'method' | 'setMethod'>) {
  const { t } = useLanguage();
  return <fieldset className="food-method"><legend className="sr-only">{t("How would you like your order?")}</legend>{(['collection', 'delivery'] as const).map(value => <label key={value} className={method === value ? 'selected' : ''}><input type="radio" name="fulfilment" value={value} checked={method === value} onChange={() => setMethod(value)} /><strong>{t(value === 'collection' ? 'Pick it up' : 'Bring it to me')}</strong><small>{t(value === 'collection' ? 'Collection · no fee' : 'Delivery · £2.99')}</small></label>)}</fieldset>
}
export function OrderSummary({ lines, change, method, coupon, setCoupon }: OrderProps) {
  const { t } = useLanguage();
  const [code, setCode] = useState('')
  const [feedback, setFeedback] = useState('')
  const price = totals(lines, method, coupon)
  return <div className="food-summary"><h2>{t("Your good food.")}</h2><ul className="food-basket-lines">{lines.map(line => { const item = menu.find(item => item.id === line.itemId)!; return <li key={line.key}><div><strong>{t(item.name)}</strong><small>{t(item.category === 'Pizza' ? `${line.large ? '14-inch' : '12-inch'} pizza${line.dip ? ' · garlic dip' : ''}` : item.category)}</small><div className="food-quantity"><button type="button" aria-label={t(`Decrease ${item.name}`)} onClick={() => change(line.key, line.quantity - 1)}>−</button><span aria-label={t("Quantity")}>{line.quantity}</span><button type="button" aria-label={t(`Increase ${item.name}`)} disabled={line.quantity >= 20} onClick={() => change(line.key, line.quantity + 1)}>+</button><button type="button" className="food-remove" onClick={() => change(line.key, 0)}>{t("Remove")}</button></div></div><strong>{money(linePrice(line) * line.quantity)}</strong></li> })}</ul>
    <div className="food-promo"><label htmlFor="offer-code">{t("Got an offer code?")}</label><div><input id="offer-code" value={code} onChange={event => setCode(event.target.value)} maxLength={20} placeholder={t("Try HELLO10")} /><button type="button" onClick={() => { const valid = code.trim().toUpperCase() === 'HELLO10'; setCoupon(valid); setFeedback(valid ? 'HELLO10 applied. We’ll use whichever offer saves you more.' : 'That code isn’t recognised. Try HELLO10.') }}>{t("Apply")}</button></div>{coupon && <button className="food-remove" type="button" onClick={() => { setCoupon(false); setCode(''); setFeedback('Offer code removed.') }}>{t("Remove HELLO10")}</button>}<p role="status">{feedback}</p></div>
    <dl className="food-totals"><div><dt>{t("Subtotal")}</dt><dd>{money(price.subtotal)}</dd></div>{price.discount > 0 && <div className="food-saving"><dt>{t(price.offer)}</dt><dd>−{money(price.discount)}</dd></div>}<div><dt>{t(method === 'collection' ? 'Collection' : 'Delivery')}</dt><dd>{t(method === 'collection' ? 'Free' : money(price.delivery))}</dd></div><div className="food-grand-total"><dt>{t("Total")}</dt><dd data-testid="order-total">{money(price.total)}</dd></div></dl><p className="food-fine">{t("All demo prices include VAT. Offers don’t stack: the bigger saving wins. Delivery minimum £15 before discounts.")}</p>
  </div>
}

export function Basket(props: OrderProps) {
  const { t } = useLanguage();
  const price = totals(props.lines, props.method, props.coupon)
  const canCheckout = props.method === 'collection' || price.subtotal >= 1500
  if (!props.lines.length) return <EmptyBasket />
  return <section className="food-wrap food-order-page"><p className="food-eyebrow">{t("LOOKING LIKE A GOOD NIGHT")}</p><h1>{t("Your basket.")}</h1><div className="food-order-grid"><div><MethodPicker {...props} /><div className="food-order-note"><h2>{t("A little something extra?")}</h2><p>{t("Any two pizzas save you £4 automatically. Keep adding pairs and we’ll keep the savings coming.")}</p><Link className="food-text-link" to={`${base}/menu`}>{t("Back to the menu ↗")}</Link></div><div className="food-demo-note"><strong>{t("You’re trying a demo.")}</strong><p>{t("No food is prepared, no payment is taken, and checkout details stay in this tab.")}</p></div></div><div><OrderSummary {...props} />{!canCheckout && <p role="status" className="food-error">{t("Add ")}{money(1500 - price.subtotal)}{t(" more for delivery, or choose free collection.")}</p>}{canCheckout ? <Link className="food-button food-wide" to={`${base}/checkout`}>{t("On to checkout ")}<span>→</span></Link> : <Link className="food-button food-wide" to={`${base}/menu`}>{t("Add something delicious →")}</Link>}<p className="food-fine food-centred">{t("No account needed. No surprises at the next step.")}</p></div></div></section>
}

export type DemoReceipt = { reference: string; method: Fulfilment; total: number; items: number }
export function Checkout(props: OrderProps & { complete: (receipt: DemoReceipt) => void }) {
  const { t } = useLanguage();
  const [details, setDetails] = useState({ name: '', email: '', address: '', postcode: '' })
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const price = totals(props.lines, props.method, props.coupon)
  if (!props.lines.length) return <EmptyBasket />
  function submit(event: FormEvent) {
    event.preventDefault()
    if (props.method === 'delivery' && price.subtotal < 1500) { setError('Delivery needs a £15 basket before discounts. Add an item or choose collection.'); return }
    if (!agreed) return
    props.complete({ reference: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, method: props.method, total: price.total, items: props.lines.reduce((sum, line) => sum + line.quantity, 0) })
    navigate(`${base}/confirmation`)
  }
  return <section className="food-wrap food-order-page"><Link to={`${base}/basket`} className="food-text-link">{t("← Back to your basket")}</Link><p className="food-eyebrow">{t("JUST THE LAST LITTLE DETAILS")}</p><h1>{t("Nearly dinner time.")}</h1><div className="food-order-grid"><form className="food-checkout-form" onSubmit={submit}><MethodPicker {...props} /><div className="food-checkout-heading"><h2>{t("Who’s hungry?")}</h2><button type="button" onClick={() => setDetails({ name: 'Alex Sample', email: 'alex@example.test', address: '12 Example Street', postcode: 'S1 1AA' })}>{t("Use sample details")}</button></div><p className="food-fine">{t("Try the checkout with sample details. Nothing here is sent to a restaurant.")}</p><label htmlFor="food-name">{t("Your name")}<input id="food-name" required pattern=".*\S.*" maxLength={80} value={details.name} onChange={event => setDetails({ ...details, name: event.target.value })} autoComplete="off" /></label><label htmlFor="food-email">{t("Email address")}<input id="food-email" required type="email" maxLength={254} value={details.email} onChange={event => setDetails({ ...details, email: event.target.value })} autoComplete="off" /></label>{props.method === 'delivery' && <><h2>{t("Where are we heading?")}</h2><label htmlFor="food-address">{t("Delivery address")}<input id="food-address" required pattern=".*\S.*" maxLength={200} value={details.address} onChange={event => setDetails({ ...details, address: event.target.value })} autoComplete="off" /></label><label htmlFor="food-postcode">{t("UK postcode")}<input id="food-postcode" required pattern="[A-Za-z]{1,2}[0-9][A-Za-z0-9]? ?[0-9][A-Za-z]{2}" maxLength={8} value={details.postcode} onChange={event => setDetails({ ...details, postcode: event.target.value })} autoComplete="off" /><small>{t("Example: S1 1AA. Delivery areas are illustrative in this demo.")}</small></label></>}
      <div className="food-demo-note"><strong>{t("Payment: demo mode")}</strong><p>{t("No card details needed. This is a walkthrough, so you won’t be charged.")}</p></div><label className="food-checkbox"><input type="checkbox" required checked={agreed} onChange={event => setAgreed(event.target.checked)} /><span>{t("I understand this is a demo. No real food order will be placed.")}</span></label>{error && <p role="alert" className="food-error">{t(error)}</p>}<button className="food-button food-wide" type="submit">{t("Place demo order · ")}{money(price.total)} <span>→</span></button></form><aside><OrderSummary {...props} /><div className="food-allergy"><strong>{t("A note about allergies")}</strong><p>{t("Menu ingredients and allergen notes are examples. For a real order, check directly with the restaurant before ordering.")}</p></div></aside></div></section>
}
function EmptyBasket() {
  const { t } = useLanguage(); return <section className="food-wrap food-empty"><span aria-hidden="true">↗</span><h1>{t("Good things")}<br />{t("start with the menu.")}</h1><p>{t("Your basket is empty. Let’s find your favourite.")}</p><Link className="food-button" to={`${base}/menu`}>{t("Explore the menu →")}</Link></section> }
