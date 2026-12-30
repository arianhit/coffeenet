import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  to: string
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'dark'
  className?: string
}

export default function ButtonLink({ to, children, variant = 'primary', className = '' }: Props) {
  const styles = {
    primary: 'bg-[#d8f264] text-[#132018] hover:bg-[#cce84f]',
    secondary: 'border border-[#c8cdc6] bg-white text-[#132018] hover:border-[#132018]',
    dark: 'bg-[#132018] text-white hover:bg-[#24352a]',
  }

  return (
    <Link
      to={to}
      className={`inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-bold transition ${styles[variant]} ${className}`}
    >
      {children}
    </Link>
  )
}
