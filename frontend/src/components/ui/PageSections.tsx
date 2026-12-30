import { useLanguage } from '../../i18n/LanguageProvider'
import type { ReactNode } from 'react'
import ButtonLink from './ButtonLink'
import Container from './Container'
import { siteConfig } from '../../config/site'

export function PageIntro({ eyebrow, title, emphasis, children }: { eyebrow: string; title: string; emphasis: string; children: ReactNode }) {
  const { t } = useLanguage();
  return <section className="pricing-intro pb-14 pt-14 sm:pb-20 sm:pt-20"><Container><div className="mx-auto max-w-3xl text-center"><p className="eyebrow text-brand-orange">{t(eyebrow)}</p><h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-[-0.05em] sm:text-6xl">{t(title)}<br /><em className="hero-emphasis">{t(emphasis)}</em></h1><p className="mx-auto mt-6 max-w-xl text-base leading-7 text-brand-muted sm:text-lg">{t(children)}</p></div></Container></section>
}

export function PageCta({ title = 'Let’s see how your business could work better.', children = 'Start with a free business visit. We see how your business works and discuss practical ways to save time and money. Assessments from £99 and tailored projects from £199 are agreed separately; monthly support from £29 is optional.' }: { title?: string; children?: ReactNode }) {
  const { t } = useLanguage();
  return <section className="py-16 sm:py-24"><Container><div className="rounded-[2rem] bg-[#e9eddf] px-6 py-12 text-center sm:p-14"><p className="eyebrow text-[#4d6040]">{t("Good things start with a conversation")}</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t(title)}</h2><p className="mx-auto mt-4 max-w-xl leading-7 text-brand-muted">{t(children)}</p><ButtonLink to={siteConfig.primaryCta.to} variant="navy" className="mt-7">{t(siteConfig.primaryCta.label)} <span aria-hidden="true" className="ml-3">↗</span></ButtonLink><p className="mt-4 text-xs text-brand-muted">{t("Any business, any industry. Starting locally in South Yorkshire.")}</p></div></Container></section>
}

export function FeatureCards({ items }: { items: { icon: string; title: string; copy: string }[] }) {
  const { t } = useLanguage();
  return <div className="grid gap-5 md:grid-cols-3">{items.map(item => <article key={item.title} className="rounded-3xl border border-brand-navy/10 bg-white p-7 sm:p-8"><span aria-hidden="true" className="benefit-icon">{item.icon}</span><h3 className="mt-6 text-xl font-semibold tracking-tight">{t(item.title)}</h3><p className="mt-3 text-sm leading-7 text-brand-muted">{t(item.copy)}</p></article>)}</div>
}
