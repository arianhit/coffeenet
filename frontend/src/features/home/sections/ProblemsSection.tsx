import { useLanguage } from '../../../i18n/LanguageProvider'
import Container from '../../../components/ui/Container'

const principles = [
  { number: '01', title: 'We visit', subtitle: 'At your workplace', body: 'A real conversation, where the work happens.' },
  { number: '02', title: 'We identify', subtitle: 'Real opportunities', body: 'A fresh pair of eyes on your everyday challenges.' },
  { number: '03', title: 'We improve', subtitle: 'Practical solutions', body: 'Hands-on help to turn a good idea into a better way.' },
]

export default function ProblemsSection() {
  const { t } = useLanguage();
  return (
    <section className="visit-principles" aria-label={t("The Coffeenet approach")}>
      <Container className="visit-principles-grid">
        {principles.map(item => <article key={item.title}>
          <span className="visit-principle-number" aria-hidden="true">{item.number}</span>
          <div><h2>{t(item.title)}</h2><p className="visit-principle-subtitle">{t(item.subtitle)}</p><p className="visit-principle-body">{t(item.body)}</p></div>
        </article>)}
      </Container>
    </section>
  )
}
