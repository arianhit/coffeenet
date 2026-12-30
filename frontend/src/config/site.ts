import type { NavItem } from '../types/site'

export const siteConfig = {
  name: 'Coffeenet',
  wordmark: 'COFFEENET',
  email: 'info@coffeenet.uk',
  emailHref: 'mailto:info@coffeenet.uk',
  description:
    'We help small businesses find and fix the processes that waste their time and money. Practical improvements for businesses across South Yorkshire.',
  primaryCta: {
    label: 'Request a Free Business Visit',
    to: '/enquiry?type=visit',
  },
} as const

export const mainNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'How We Work', to: '/#how-we-work' },
  { label: 'Industries', to: '/#industries' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/#request-visit' },
]

export const footerNavigation: NavItem[] = [
  ...mainNavigation,
  { label: 'Send an enquiry', to: '/enquiry' },
  { label: 'Book a call', to: '/book-a-call' },
]

export const supportNavigation: NavItem[] = [
  { label: 'Business improvement assessment', to: '/business-assessment' },
  { label: 'Business process improvement', to: '/process-improvement' },
  { label: 'Automation examples', to: '/automation' },
  { label: 'Example websites', to: '/work' },
  { label: 'Free website review', to: '/free-review' },
]

export const legalNavigation: NavItem[] = [
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Cookies', to: '/cookies' },
]

