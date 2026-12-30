import { useLanguage } from '../../i18n/LanguageProvider'
import { Link } from 'react-router'
import { footerNavigation, legalNavigation, supportNavigation, siteConfig } from '../../config/site'
import Container from '../ui/Container'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-brand-navy text-white">
      <Container className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:py-16">
        <div>
          <BrandLogo inverse />
          <p className="mt-5 max-w-md text-sm leading-6 text-white/65">{t(siteConfig.description)}</p>
          <Link to={siteConfig.primaryCta.to} className="mt-5 inline-flex min-h-11 items-center gap-3 text-sm text-white underline underline-offset-4">{t(siteConfig.primaryCta.label)}</Link>
          <div><a href={siteConfig.emailHref} className="inline-flex min-h-11 items-center text-sm text-white underline underline-offset-4">{t("Email: ")}{siteConfig.email}</a></div>
        </div>

        <FooterColumn title={t("Explore")} links={footerNavigation} />
        <FooterColumn title={t("Practical support")} links={supportNavigation} />
        <FooterColumn title={t("Legal")} links={legalNavigation} />
      </Container>

      <div className="border-t border-white/10">
        <Container className="py-5 text-center text-xs text-white/45">{t("© 2026 Coffeenet. All rights reserved.")}</Container>
      </div>
    </footer>
  )
}

type FooterColumnProps = {
  title: string
  links: { label: string; to: string }[]
}

function FooterColumn({ title, links }: FooterColumnProps) {
  const { t } = useLanguage();
  return (
    <div>
      <p className="text-sm font-black">{t(title)}</p>
      <div className="mt-4 grid gap-3">
        {links.map((item) => (
          <Link key={item.to} to={item.to} className="text-sm text-white/60 transition hover:text-white">
            {t(item.label)}
          </Link>
        ))}
      </div>
    </div>
  )
}
