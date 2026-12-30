import { useLanguage } from '../../i18n/LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { mainNavigation, siteConfig } from '../../config/site'
import ButtonLink from '../ui/ButtonLink'
import Container from '../ui/Container'
import BrandLogo from './BrandLogo'
import CallLink from '../ui/CallLink'
import LanguageSwitch from './LanguageSwitch'

export default function Navbar() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname, location.hash])

  function isItemActive(to: string) {
    const [pathname, hash] = to.split('#')
    if (location.pathname !== pathname) return false
    if (hash) return location.hash === `#${hash}`
    return pathname !== '/' || !location.hash
  }

  useEffect(() => {
    if (!isOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        menuButton.current?.focus()
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  return (
    <header className="sticky top-0 z-50 border-b border-brand-navy/10 bg-white/95 shadow-[0_4px_24px_rgb(1_34_78_/_0.04)] backdrop-blur-xl">
      <div className="header-contact-bar"><Container className="header-contact-content"><a href={siteConfig.emailHref} dir="ltr" className="header-email inline-flex min-h-11 items-center underline underline-offset-4">{siteConfig.email}</a><div className="header-contact-actions"><CallLink /><LanguageSwitch /></div></Container></div>
      <Container className="flex min-h-[5.5rem] items-center justify-between gap-3 py-2 sm:min-h-[6.5rem] xl:min-h-28">
        <BrandLogo prominent />

        <nav className="hidden items-center gap-0.5 rounded-full border border-brand-navy/5 bg-brand-surface p-1 xl:flex" aria-label={t("Main navigation")}>
          {mainNavigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isItemActive(item.to) ? (item.to.includes('#') ? 'location' : 'page') : undefined}
              className={`relative inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-semibold transition ${
                  isItemActive(item.to) ? 'bg-white text-brand-orange-dark shadow-sm ring-1 ring-brand-orange/15' : 'text-brand-navy/80 hover:bg-white hover:text-brand-orange-dark'
                }`
              }
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 xl:flex">
          <ButtonLink to={siteConfig.primaryCta.to} className="max-w-[19rem] gap-2 whitespace-normal px-4 py-3 text-center leading-snug shadow-[0_4px_12px_rgb(178_84_18_/_0.15)]">
            {t(siteConfig.primaryCta.label)}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </ButtonLink>
        </div>

        <button
          type="button"
          ref={menuButton}
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-brand-navy/10 bg-brand-surface text-brand-navy transition hover:border-brand-orange/30 hover:bg-brand-orange-soft xl:hidden"
          onClick={() => setIsOpen((value) => !value)}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          aria-label={t(isOpen ? 'Close navigation' : 'Open navigation')}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d={isOpen ? 'M6 6l12 12M6 18 18 6' : 'M4 7h16M4 12h16M4 17h10'} />
          </svg>
        </button>
      </Container>

      {isOpen ? (
        <div id="mobile-navigation" className="max-h-[calc(100dvh-7rem)] overflow-y-auto border-t border-brand-navy/10 bg-white xl:hidden">
          <Container className="py-5">
            <nav className="flex flex-col gap-2" aria-label={t("Mobile navigation")} onClick={() => setIsOpen(false)}>
              {mainNavigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isItemActive(item.to) ? (item.to.includes('#') ? 'location' : 'page') : undefined}
                  className={`flex min-h-12 items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      isItemActive(item.to) ? 'bg-brand-orange-soft text-brand-orange-dark' : 'text-brand-navy hover:bg-brand-navy/5'
                    }`
                  }
                >
                  {t(item.label)}
                  <span aria-hidden="true" className="text-brand-orange">↗</span>
                </Link>
              ))}
              <ButtonLink to={siteConfig.primaryCta.to} className="mt-3 w-full">
                {t(siteConfig.primaryCta.label)}
              </ButtonLink>
              <ButtonLink to="/enquiry" variant="secondary" className="w-full">{t("Send an enquiry")}</ButtonLink>
              <CallLink className="w-full" />
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  )
}

