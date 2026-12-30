import type { PropsWithChildren } from 'react'
import { Link } from 'react-router'

type ButtonVariant = 'primary' | 'secondary' | 'navy' | 'ghost'

type ButtonLinkProps = PropsWithChildren<{
  to: string
  variant?: ButtonVariant
  className?: string
}>

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-orange text-white shadow-sm hover:bg-brand-orange-dark focus-visible:outline-brand-orange',
  secondary:
    'border border-brand-navy/15 bg-white text-brand-navy hover:border-brand-navy/30 hover:bg-brand-soft focus-visible:outline-brand-navy',
  navy:
    'bg-brand-navy text-white shadow-sm hover:bg-brand-navy-dark focus-visible:outline-brand-navy',
  ghost:
    'text-brand-navy hover:bg-brand-navy/5 focus-visible:outline-brand-navy',
}

export default function ButtonLink({
  children,
  to,
  variant = 'primary',
  className = '',
}: ButtonLinkProps) {
  return (
    <Link
      to={to}
      className={`coffeenet-button coffeenet-button-${variant} inline-flex min-h-12 items-center justify-center rounded-full px-6 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${variants[variant]} ${className}`}
    >
      {children}
    </Link>
  )
}
