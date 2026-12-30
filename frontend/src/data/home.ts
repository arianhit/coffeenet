import type { PricingPackage, Service } from '../types/site'

export const businessProblems = [
  'Time lost to repetitive admin',
  'Enquiries and follow-ups slipping through the gaps',
  'Everyday processes that could run more smoothly',
] as const

export const services: Service[] = [
  {
    number: '01',
    title: 'Business assessments',
    body: 'A closer look at your day-to-day operations, with clear priorities and practical recommendations.',
  },
  {
    number: '02',
    title: 'Process improvement',
    body: 'Simpler ways to manage enquiries, bookings, handovers and follow-ups, built around the people doing the work.',
  },
  {
    number: '03',
    title: 'Technology solutions',
    body: 'Automation, AI, websites or connected tools where they solve a real problem. We help choose and implement what fits.',
  },
  {
    number: '04',
    title: 'Continuing support',
    body: 'Help putting changes into practice, supporting your team and checking what is working as your business develops.',
  },
]

export const processSteps = [
  'Visit',
  'Observe',
  'Identify',
  'Improve',
  'Measure',
] as const

export const visitSteps = [
  { title: processSteps[0], body: 'We come to your workplace and talk about your business, your team and what you want to improve.' },
  { title: processSteps[1], body: 'We see how work happens, listen to the people involved and understand the tools you already use.' },
  { title: processSteps[2], body: 'Together, we prioritise opportunities to save time, reduce waste or give customers a better experience.' },
  { title: processSteps[3], body: 'We agree a plan and its cost, then help put practical changes in place with your team.' },
  { title: processSteps[4], body: 'We agree what success looks like and review the changes against it, making adjustments where needed.' },
] as const

export const packages: PricingPackage[] = [
  {
    name: 'Start',
    price: '£349',
    originalPrice: '£599',
    saving: 'Save £250',
    copy: 'For small businesses that need a clear, professional online presence.',
    features: ['Up to 5 pages', 'Mobile responsive', 'Contact form', 'Basic SEO setup'],
  },
  {
    name: 'Grow',
    price: '£699',
    originalPrice: '£1,199',
    saving: 'Save £500',
    copy: 'For businesses that want their website to generate and manage more leads.',
    features: ['Up to 10 pages', 'Booking or quote system', 'Reviews + WhatsApp', 'Conversion tracking'],
    featured: true,
  },
  {
    name: 'Pro',
    price: 'From £1,199',
    originalPrice: 'From £1,999',
    saving: 'Starting price reduced by £800',
    copy: 'For businesses that need custom workflows, integrations or automation.',
    features: ['Custom functionality', 'Automation workflows', 'API integrations', 'Advanced lead systems'],
  },
]

export const automationSteps = [
  'Customer submits quote',
  'Lead is stored',
  'Business is notified',
  'Customer receives confirmation',
  'Follow-up is prepared automatically',
] as const
