import { Link } from 'react-router'

function CoffeeMark() {
  return (
    <img src="/brand/coffeenet-mark.svg" alt="" aria-hidden="true" width={64} height={64} className="h-10 w-10 shrink-0" />
  )
}

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="Coffeenet home">
      <CoffeeMark />
      <span className="text-lg font-black tracking-[-0.03em] text-[#132018]">COFFEENET</span>
    </Link>
  )
}
