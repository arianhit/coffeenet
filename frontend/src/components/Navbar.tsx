import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import ButtonLink from './ButtonLink'
import Logo from './Logo'

const links = [
  ['Automation', '/automation'],
  ['Pricing', '/pricing'],
  ['Our Work', '/work'],
  ['About', '/about'],
] as const

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-black/5 bg-[#f7f5ef]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-6 lg:px-8">
        <Logo />

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          {links.map(([label, to]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `text-sm font-semibold transition hover:text-black ${isActive ? 'text-black' : 'text-[#59645d]'}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:block">
          <ButtonLink to="/free-review" variant="dark">Free Website Review</ButtonLink>
        </div>

        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          <span className="text-xl">{open ? '×' : '☰'}</span>
        </button>
      </div>

      {open && (
        <div className="border-t border-black/5 bg-[#f7f5ef] px-5 pb-6 lg:hidden">
          <nav className="flex flex-col gap-1 pt-4" aria-label="Mobile navigation">
            <Link to="/" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold">Home</Link>
            {links.map(([label, to]) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold">
                {label}
              </Link>
            ))}
            <ButtonLink to="/free-review" variant="dark" className="mt-3">Free Website Review</ButtonLink>
          </nav>
        </div>
      )}
    </header>
  )
}
