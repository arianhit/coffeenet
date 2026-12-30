import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { pageSeo, socialImage, structuredData } from '../config/seo'
import { useLanguage } from '../i18n/LanguageProvider'

export default function Seo() {
  const { pathname } = useLocation()
  const { language, t } = useLanguage()
  useEffect(() => {
    const baseSeo = pageSeo(pathname)
    const seo = { ...baseSeo, title: t(baseSeo.title), description: t(baseSeo.description) }
    document.title = seo.title
    function meta(key: string, value: string, property = false) {
      const attribute = property ? 'property' : 'name'
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
      if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, key); document.head.append(element) }
      element.content = value
    }
    meta('description', seo.description)
    meta('robots', seo.robots)
    meta('og:title', seo.title, true)
    meta('og:description', seo.description, true)
    meta('og:url', seo.canonical, true)
    meta('og:type', 'website', true)
    meta('og:site_name', 'Coffeenet', true)
    meta('og:locale', language === 'fa' ? 'fa_IR' : 'en_GB', true)
    meta('og:image', socialImage.url, true)
    meta('og:image:secure_url', socialImage.url, true)
    meta('og:image:width', String(socialImage.width), true)
    meta('og:image:height', String(socialImage.height), true)
    meta('og:image:type', socialImage.type, true)
    meta('og:image:alt', t(socialImage.alt), true)
    meta('twitter:card', 'summary_large_image')
    meta('twitter:title', seo.title)
    meta('twitter:description', seo.description)
    meta('twitter:image', socialImage.url)
    meta('twitter:image:alt', t(socialImage.alt))
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical) }
    canonical.href = seo.canonical
    let schema = document.getElementById('coffeenet-schema')
    if (!schema) { schema = document.createElement('script'); schema.id = 'coffeenet-schema'; schema.setAttribute('type', 'application/ld+json'); document.head.append(schema) }
    const data = structuredData(pathname)
    if (language === 'fa') data['@graph'] = data['@graph'].map(item => ({ ...item,
      ...(typeof item.name === 'string' ? { name: t(item.name) } : {}),
      ...(typeof item.description === 'string' ? { description: t(item.description) } : {}),
      ...('inLanguage' in item ? { inLanguage: 'fa-IR' } : {}),
    }))
    schema.textContent = JSON.stringify(data)
  }, [pathname, language, t])
  return null
}
