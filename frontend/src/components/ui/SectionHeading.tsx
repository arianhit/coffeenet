import { useLanguage } from '../../i18n/LanguageProvider'
type SectionHeadingProps = {
  eyebrow: string
  title: string
  body?: string
  tone?: 'light' | 'dark'
}

export default function SectionHeading({
  eyebrow,
  title,
  body,
  tone = 'light',
}: SectionHeadingProps) {
  const { t } = useLanguage();
  const isDark = tone === 'dark'

  return (
    <div className="max-w-3xl">
      <p className={`eyebrow ${isDark ? 'text-brand-orange-light' : 'text-brand-orange'}`}>{t(eyebrow)}</p>
      <h2 className={`section-title mt-3 ${isDark ? 'text-white' : 'text-brand-navy'}`}>{t(title)}</h2>
      {body ? (
        <p className={`mt-5 max-w-2xl text-base leading-7 sm:text-lg ${isDark ? 'text-white/70' : 'text-brand-muted'}`}>
          {t(body)}
        </p>
      ) : null}
    </div>
  )
}
