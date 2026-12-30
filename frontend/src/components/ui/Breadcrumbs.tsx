import { useLanguage } from '../../i18n/LanguageProvider'
import { Link } from 'react-router'
import Container from './Container'

export default function Breadcrumbs({ current }: { current: string }) {
  const { t } = useLanguage();
  return <Container><nav aria-label={t("Breadcrumb")} className="pt-7 text-sm text-brand-muted"><ol className="flex flex-wrap gap-2"><li><Link to="/" className="underline underline-offset-4">{t("Home")}</Link></li><li aria-hidden="true">/</li><li aria-current="page">{t(current)}</li></ol></nav></Container>
}
