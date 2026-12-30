export type Business = {
  name: string
  industry: string
  offer: string
  location: string
  services: string
  contact: string
  style: 'clean' | 'bold' | 'elegant'
  colour: 'forest' | 'ocean' | 'clay'
}

export const initialBusiness: Business = {
  name: '', industry: '', offer: '', location: '', services: '', contact: '', style: 'clean', colour: 'forest',
}

export const palettes = {
  forest: { ink: '#254639', paper: '#edf1e8', accent: '#c8d9af' },
  ocean: { ink: '#173e59', paper: '#edf3f7', accent: '#b8d5e6' },
  clay: { ink: '#743d30', paper: '#fbefe7', accent: '#ecc6ad' },
}

export function createConcept(business: Business) {
  return {
    version: 1,
    template: 'business-one-page-v1',
    business: Object.fromEntries(Object.entries(business).map(([key, value]) => [key, value.trim()])),
    headline: business.name.trim(),
    description: business.offer.trim(),
    services: business.services.split('\n').map(value => value.trim()).filter(Boolean),
    palette: palettes[business.colour],
  }
}
