export type NavItem = {
  label: string
  to: string
}

export type SiteRoute = {
  path: string
  title: string
  description: string
}

export type Service = {
  number: string
  title: string
  body: string
}

export type PricingPackage = {
  name: string
  price: string
  originalPrice: string
  saving: string
  copy: string
  features: string[]
  featured?: boolean
}
