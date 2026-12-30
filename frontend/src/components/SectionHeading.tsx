type Props = {
  eyebrow?: string
  title: string
  body?: string
  align?: 'left' | 'center'
}

export default function SectionHeading({ eyebrow, title, body, align = 'left' }: Props) {
  const alignment = align === 'center' ? 'mx-auto text-center' : ''

  return (
    <div className={`max-w-2xl ${alignment}`}>
      {eyebrow && <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-[#65726a]">{eyebrow}</p>}
      <h2 className="text-3xl font-black tracking-[-0.04em] text-[#132018] sm:text-4xl">{title}</h2>
      {body && <p className="mt-4 text-base leading-7 text-[#59645d] sm:text-lg">{body}</p>}
    </div>
  )
}
