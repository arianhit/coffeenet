import { packages } from '../../data/home'

export type Requirements = { existing: string; pages: string; features: string[]; support: string }
export const requirementOptions = [
  [{ value: 'new', label: 'My first website', hint: 'Start from scratch.' }, { value: 'refresh', label: 'Replace or refresh my website', hint: 'We’ll discuss your current site.' }, { value: 'unsure', label: 'Not sure yet', hint: 'Help me work it out.' }],
  [{ value: 'small', label: '1–5 pages', hint: 'Home, about, services, gallery and contact.' }, { value: 'medium', label: '6–10 pages', hint: 'More services, locations or detailed content.' }, { value: 'large', label: 'More than 10 pages', hint: 'A larger site with room to grow.' }, { value: 'unsure', label: 'Help me decide', hint: 'Use a small website as a starting point.' }],
  [{ value: 'simple', label: 'Just a simple website', hint: 'Show your business, services and contact details, with a standard enquiry form.' }, { value: 'unsure', label: 'Help me choose', hint: 'Talk me through what would work best for my business.' }, { value: 'booking', label: 'Bookings or quote requests', hint: 'Let customers request your services.' }, { value: 'payments', label: 'Online payments or a shop', hint: 'Sell products or take payments.' }, { value: 'automation', label: 'Automation or integrations', hint: 'Connect systems and reduce repetitive admin.' }],
  [{ value: 'yes', label: 'I’d like ongoing support', hint: 'Discuss hosting, updates and maintenance.' }, { value: 'no', label: 'Just the website build', hint: 'Discuss launch arrangements separately.' }, { value: 'unsure', label: 'Help me decide', hint: 'Explain the options before I choose.' }],
] as const

export function getEstimate(requirements: Requirements) {
  const custom = requirements.pages === 'large' || requirements.features.some(feature => feature === 'payments' || feature === 'automation')
  const tier = custom ? 2 : requirements.pages === 'medium' || requirements.features.includes('booking') ? 1 : 0
  const pkg = packages[tier]
  const amount = (value: string) => Number(value.replace(/[^\d]/g, ''))
  const extras = (requirements.pages === 'large' ? 500 : 0) + (requirements.features.includes('payments') ? 400 : 0) + (requirements.features.includes('automation') ? 400 : 0)
  return { name: pkg.name, low: amount(pkg.price) + extras, high: amount(pkg.originalPrice) + extras, reason: custom ? 'A Pro starting point for a larger website or custom functionality.' : tier === 1 ? 'A Grow starting point for more pages or a booking / quote system.' : 'A Start starting point for up to five pages, mobile design and a contact form.' }
}

export function priceRange(estimate: ReturnType<typeof getEstimate>) {
  const currency = (value: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(value)
  return `${currency(estimate.low)}–${currency(estimate.high)}`
}

export function requirementLabels(requirements: Requirements) {
  const label = (index: number, value: string) => requirementOptions[index].find(option => option.value === value)?.label ?? 'Help me decide'
  return [label(0, requirements.existing), label(1, requirements.pages), requirements.features.length ? requirements.features.map(value => label(2, value)).join(', ') : 'Contact form / help me decide', label(3, requirements.support)]
}
