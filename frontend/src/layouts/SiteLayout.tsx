import '../styles/coffeenet.css'
import '../styles/languages.css'
import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'

export default function SiteLayout() {
  const { pathname, hash, key } = useLocation()
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let section: HTMLElement | null = null
      if (hash) {
        try {
          section = document.getElementById(decodeURIComponent(hash.slice(1)))
        } catch {
          // A malformed URL fragment should still leave the page usable.
        }
      }

      if (section) {
        if (!section.hasAttribute('tabindex')) {
          section.setAttribute('tabindex', '-1')
          section.addEventListener('blur', () => section?.removeAttribute('tabindex'), { once: true })
        }
        section.focus({ preventScroll: true })
        section.scrollIntoView({ block: 'start', behavior: 'instant' })
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        main.current?.focus({ preventScroll: true })
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [pathname, hash, key])

  return (
    <div className="coffeenet-site flex min-h-screen flex-col bg-brand-surface">
      <Navbar />
      <main ref={main} tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
