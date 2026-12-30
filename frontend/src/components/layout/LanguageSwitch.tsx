import { useLanguage } from '../../i18n/LanguageProvider'

export default function LanguageSwitch() {
  const { language, loading, error, setLanguage } = useLanguage()
  return <div className="language-switch" role="group" aria-busy={loading} aria-label={language === 'fa' ? 'انتخاب زبان' : 'Choose language'} dir="ltr">
    <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
    <span aria-hidden="true">/</span>
    <button type="button" lang="fa" dir="rtl" aria-pressed={language === 'fa'} disabled={loading} onClick={() => setLanguage('fa')}>{loading ? '…' : 'فارسی'}</button>
    {error && <span role="alert" lang="fa" dir="rtl">{error}</span>}
  </div>
}
