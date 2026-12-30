import { useLanguage } from '../i18n/LanguageProvider'
import { PageIntro } from '../components/ui/PageSections'
import PreviewSection from '../features/home/sections/PreviewSection'
import FinalCtaSection from '../features/home/sections/FinalCtaSection'
export default function WorkPage() {
  const { t } = useLanguage(); return <><PageIntro eyebrow={t("Example websites · one possible solution")} title={t("Ideas for your website.")} emphasis={t("Whatever your business does.")}>{t("A website can be one part of making your business work better. Explore five interactive demos, online ordering at Anglo Saxon and the MT decoration application for private enquiries, scheduling and customer tracking. We welcome businesses in any industry, including those not shown here.")}</PageIntro><PreviewSection /><FinalCtaSection /></> }
