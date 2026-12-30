import { siteConfig } from '../config/site'

export const businessOffers = [
  { label: 'Start here', title: 'Discover what your business could improve', price: 'Free', plannedStandardPrice: '', format: 'initial conversation', copy: 'Tell us what takes too long, costs too much or gets missed. We start by understanding how your business works and discuss where an improvement could help.', detail: 'A free, no-obligation conversation. Request a free initial visit so we can see how your business works. We contact you to arrange a suitable time.', cta: siteConfig.primaryCta.label, to: siteConfig.primaryCta.to },
  { label: 'Understand the problem', title: 'Get a practical improvement plan', price: 'From £99', plannedStandardPrice: 'From £149', format: 'fixed assessment', copy: 'We take a closer look at an agreed process, identify what is getting in the way and give you a practical plan with clear priorities and recommended next steps.', detail: 'A fixed piece of work with an agreed scope, deliverables and total price before it starts. You can decide whether to take the plan further.', cta: 'Discuss an assessment', to: '/enquiry?type=assessment' },
  { label: 'Make the improvement', title: 'We help put the solution into practice', price: 'From £199', plannedStandardPrice: 'From £750', format: 'tailored project', copy: 'We help make the agreed change happen. That might mean a clearer process, better use of existing tools, automation or practical technology.', detail: 'A project built around the improvement you need. We agree what will be delivered, the timescale and the total price before work begins.', cta: 'Discuss your project', to: '/enquiry?type=project' },
]


export const monthlySupportOffer = { price: '£29', plannedStandardPrice: '£99' } as const
