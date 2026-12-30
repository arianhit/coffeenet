import { Link } from 'react-router'
import Logo from './Logo'

const footerLinks = [
  ['Automation', '/automation'],
  ['Pricing', '/pricing'],
  ['Our Work', '/work'],
  ['About', '/about'],
  ['Contact', '/contact'],
]

export default function Footer() {
  return (
    <footer className="border-t border-black/5 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-6 text-[#65726a]">
            Websites and simple automation for small UK businesses that want more enquiries and less repetitive admin.
          </p>
        </div>
        <div>
          <p className="text-sm font-black text-[#132018]">Explore</p>
          <div className="mt-4 grid gap-3">
            {footerLinks.map(([label, to]) => (
              <Link key={to} to={to} className="text-sm text-[#65726a] hover:text-[#132018]">{label}</Link>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-black text-[#132018]">Legal</p>
          <div className="mt-4 grid gap-3">
            <Link to="/privacy" className="text-sm text-[#65726a] hover:text-[#132018]">Privacy</Link>
            <Link to="/terms" className="text-sm text-[#65726a] hover:text-[#132018]">Terms</Link>
            <Link to="/cookies" className="text-sm text-[#65726a] hover:text-[#132018]">Cookies</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-black/5 px-5 py-5 text-center text-xs text-[#7a847e]">
        © 2026 Coffeenet. All rights reserved.
      </div>
    </footer>
  )
}
