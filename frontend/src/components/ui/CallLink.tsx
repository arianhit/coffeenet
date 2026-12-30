import { useLanguage } from '../../i18n/LanguageProvider'
import { Link } from 'react-router'

export default function CallLink({ className = '' }: { className?: string }) {
  const { t } = useLanguage();
  return <Link to="/book-a-call" className={`coffeenet-call ${className}`}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18m-12 5 2 2 4-4" /></svg><span>{t("Book a call")}</span></Link>
}
