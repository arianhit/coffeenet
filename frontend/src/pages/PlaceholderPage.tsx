import { useLanguage } from '../i18n/LanguageProvider'
import ButtonLink from '../components/ui/ButtonLink'
import Container from '../components/ui/Container'

type PlaceholderPageProps = {
  title: string
  description?: string
}

export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  const { t } = useLanguage();
  return (
    <section className="section-space min-h-[62vh] bg-brand-surface">
      <Container>
        <div className="max-w-3xl rounded-[2rem] border border-brand-navy/10 bg-white p-8 shadow-sm sm:p-12">
          <p className="eyebrow text-brand-orange">{t("Coffeenet")}</p>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.05em] text-brand-navy sm:text-5xl">{t(title)}</h1>
          {description ? <p className="mt-5 max-w-2xl text-lg leading-8 text-brand-muted">{description}</p> : null}
          <p className="mt-4 text-sm leading-6 text-brand-muted">{t("Visit the homepage to explore how we work, see practical solutions or book a free business improvement conversation.")}</p>
          <ButtonLink to="/" variant="secondary" className="mt-7">{t("Back to homepage")}</ButtonLink>
        </div>
      </Container>
    </section>
  )
}
