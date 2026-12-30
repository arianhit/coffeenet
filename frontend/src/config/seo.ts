import { businessOffers, monthlySupportOffer } from '../data/businessOffers'
import { siteConfig } from './site'

export const siteUrl = 'https://coffeenet.uk'

export const seoPages: Record<string, { title: string; description: string; canonical?: string; noindex?: boolean }> = {
  '/': { title: 'Small Business Improvement in South Yorkshire | Coffeenet', description: 'Find and fix processes that waste time and money. Coffeenet helps small businesses across South Yorkshire with practical improvements. Request a free visit.' },
  '/pricing': { title: 'Business Improvement Pricing & Free Visit | Coffeenet', description: 'Start with a free visit. Introductory offers: improvement assessments from £99, tailored projects from £199 and optional support from £29/month.' },
  '/automation': { title: 'Business Automation in Sheffield & Rotherham | Coffeenet', description: 'Reduce repetitive admin with practical business automation from Coffeenet. Explore simpler enquiry handling, follow-up and everyday workflows.' },
  '/business-assessment': { title: 'Business Improvement Assessment from £99 | Coffeenet', description: 'Find what to improve first. Practical business assessments for small businesses in South Yorkshire, from £99. Start with a free initial workplace visit.' },
  '/process-improvement': { title: 'Business Process Improvement in South Yorkshire | Coffeenet', description: 'Practical process improvement for small businesses in Sheffield, Rotherham, Barnsley and Doncaster. Reduce repetitive admin and delays. Start with a free visit.' },
  '/work': { title: 'Small Business Website Design Examples | Coffeenet', description: 'Explore Coffeenet demonstration websites for builders, restaurants, barbers, garages, salons and cafés. Find inspiration for your own business website.' },
  '/about': { title: 'About Coffeenet | Business Improvement in South Yorkshire', description: 'Coffeenet visits small businesses across South Yorkshire to understand daily work and help implement better processes, automation and practical technology.' },
  '/website-studio': { title: 'Explore Small Business Website Previews | Coffeenet', description: 'Explore website examples and the MT decoration business application from Coffeenet. Ideas for businesses in any industry, with optional website enquiries and no sign-up to browse.' },
  '/free-review': { title: 'Free Small Business Website Review | Coffeenet', description: 'Request a free website review from Coffeenet. Share your website and discover practical improvements to help customers find you and get in touch.' },
  '/enquiry': { title: 'Request a Free Business Visit in South Yorkshire | Coffeenet', description: 'Request a free initial business visit or ask Coffeenet about process improvements, technology and support. Any business, any industry, starting in South Yorkshire.' },
  '/contact': { title: 'Request a Free Business Visit in South Yorkshire | Coffeenet', description: 'Contact Coffeenet about a free initial business visit, everyday operational challenges, practical technology or a website project.', canonical: '/enquiry' },
  '/book-a-call': { title: 'Book a Free Business Improvement Call | Coffeenet', description: 'Book a free business improvement conversation. Tell us what wastes time or money, choose an available UK call time and discuss practical next steps.' },
  '/privacy': { title: 'Privacy Policy | Coffeenet', description: 'Read how Coffeenet handles business enquiries, visit requests, call bookings, website reviews and your personal information.' },
  '/terms': { title: 'Terms | Coffeenet', description: 'Read the terms for Coffeenet business visit requests, free calls, website previews, estimates and separately agreed paid work.' },
  '/cookies': { title: 'Cookie Policy | Coffeenet', description: 'Find out about necessary cookies and temporary storage used on the Coffeenet website.' },
}

// Canonical public pages included in the published sitemap.
// Keep these aligned with the active routes; the build validates each rendered page.
export const sitemapPaths = [
  '/', '/pricing', '/business-assessment', '/process-improvement', '/about', '/enquiry', '/book-a-call',
  '/work', '/automation', '/website-studio', '/free-review',
  '/privacy', '/terms', '/cookies',
] as const

export function pageSeo(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const page = seoPages[path] ?? (path === '/website-studio/custom' ? {
    title: 'Create a Website Concept & Brochure | Coffeenet',
    description: 'Explore a free draft website concept and brochure for your business. An optional planning tool from Coffeenet, your local business improvement partner.',
    noindex: true,
    canonical: '/website-studio/custom',
  } : undefined)
  return {
    title: page?.title ?? (path.startsWith('/preview/') ? 'Demonstration Website | Coffeenet' : path === '/inbox' || path === '/quote-inbox' ? 'Owner inbox | Coffeenet' : 'Coffeenet'),
    description: page?.description ?? 'Coffeenet helps small businesses across South Yorkshire improve everyday processes, reduce repetitive admin and put practical technology to work.',
    canonical: `${siteUrl}${page?.canonical ?? path}`,
    robots: page && !page.noindex ? 'index, follow, max-image-preview:large' : 'noindex, follow',
  }
}

export const socialImage = {
  url: siteUrl + '/demos/construction/planning.jpg',
  width: 1800,
  height: 1013,
  type: 'image/jpeg',
  alt: 'Illustrative workplace photograph: a trades professional reviewing building plans',
} as const

const organizationId = siteUrl + '/#organization'
const catalogId = siteUrl + '/#business-improvement-services'
const areaServed = { '@type': 'AdministrativeArea', name: 'South Yorkshire', containedInPlace: { '@type': 'Country', name: 'United Kingdom' } }
const servicePaths = ['/enquiry?type=visit', '/business-assessment', '/process-improvement']
const breadcrumbLabels: Record<string, string> = {
  '/business-assessment': 'Business improvement assessment',
  '/process-improvement': 'Business process improvement',
  '/automation': 'Business automation',
}

export const businessSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': organizationId, name: siteConfig.name, url: siteUrl + '/',
      logo: { '@type': 'ImageObject', url: siteUrl + '/brand/coffeenet-mark.png', width: 720, height: 623 },
      email: siteConfig.email, description: siteConfig.description, areaServed,
      knowsAbout: ['Business process improvement', 'Workflow automation', 'Practical business technology'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'business enquiries', email: siteConfig.email, availableLanguage: 'English' } },
    { '@type': 'WebSite', '@id': siteUrl + '/#website', url: siteUrl + '/', name: siteConfig.name, publisher: { '@id': organizationId }, inLanguage: 'en-GB' },
  ],
}

function startingPrice(label: string) { return Number(label.replace(/[^0-9.]/g, '')) }

function offerCatalog() {
  const names = ['Free initial business visit', 'Business improvement assessment', 'Practical improvement implementation']
  const offers = businessOffers.map((offer, index) => ({
    '@type': 'Offer', url: siteUrl + offer.to,
    description: index === 0 ? 'Free initial visit and conversation, arranged after your request.' : 'Introductory starting price. Final scope and total price agreed before work begins.',
    priceSpecification: { '@type': 'PriceSpecification', minPrice: startingPrice(offer.price), priceCurrency: 'GBP' },
    itemOffered: { '@type': 'Service', name: names[index], serviceType: names[index], description: offer.copy, provider: { '@id': organizationId }, areaServed, url: siteUrl + servicePaths[index] },
  }))
  return { '@type': 'OfferCatalog', '@id': catalogId, name: 'Practical business improvement services', itemListElement: [
    ...offers,
    { '@type': 'Offer', url: siteUrl + '/enquiry?type=support', description: 'Optional introductory monthly support. Scope, rate and terms agreed separately.',
      priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: startingPrice(monthlySupportOffer.price), priceCurrency: 'GBP', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON', unitText: 'month' } },
      itemOffered: { '@type': 'Service', name: 'Optional continuing business support', serviceType: 'Continuing business improvement support', provider: { '@id': organizationId }, areaServed, url: siteUrl + '/pricing' } },
  ] }
}

export function structuredData(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const seo = pageSeo(path)
  const showsOffers = path === '/' || path === '/pricing'
  const graph: Record<string, unknown>[] = [...businessSchema['@graph']]
  if (showsOffers) {
    graph[0] = { ...graph[0], hasOfferCatalog: { '@id': catalogId } }
    graph.push(offerCatalog())
  }
  const serviceIndex = path === '/business-assessment' ? 1 : path === '/process-improvement' ? 2 : -1
  if (serviceIndex > 0) {
    const offer = offerCatalog().itemListElement[serviceIndex]
    graph.push({ ...offer.itemOffered, '@id': seo.canonical + '#service', offers: { ...offer, itemOffered: undefined } })
  }
  const breadcrumb = breadcrumbLabels[path]
  if (breadcrumb) graph.push({ '@type': 'BreadcrumbList', '@id': seo.canonical + '#breadcrumb', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl + '/' },
    { '@type': 'ListItem', position: 2, name: breadcrumb, item: seo.canonical },
  ] })
  const pageType = path === '/about' ? 'AboutPage' : path === '/work' ? 'CollectionPage' : path === '/enquiry' || path === '/contact' ? 'ContactPage' : 'WebPage'
  graph.push({ '@type': pageType, '@id': seo.canonical + '#webpage', url: seo.canonical, name: seo.title, description: seo.description,
    isPartOf: { '@id': siteUrl + '/#website' }, about: { '@id': organizationId }, inLanguage: 'en-GB',
    ...(showsOffers ? { mainEntity: { '@id': catalogId } } : {}),
    ...(serviceIndex > 0 ? { mainEntity: { '@id': seo.canonical + '#service' } } : {}),
    ...(breadcrumb ? { breadcrumb: { '@id': seo.canonical + '#breadcrumb' } } : {}),
    ...(path === '/' ? { primaryImageOfPage: { '@type': 'ImageObject', url: socialImage.url, width: socialImage.width, height: socialImage.height, caption: socialImage.alt } } : {}),
  })
  return { '@context': businessSchema['@context'], '@graph': graph }
}
