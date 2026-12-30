import { useLanguage } from '../../i18n/LanguageProvider'
import type { Business } from '../studio/model'

export default function BusinessEnquiryDetails({ business }: { business: Business }) {
  const { t } = useLanguage();
  return <dl className="business-enquiry-inbox-details mt-5 grid gap-4 rounded-xl bg-brand-soft p-5 text-sm sm:grid-cols-2">
    <div><dt className="font-semibold">{t("Industry / business type")}</dt><dd className="mt-1 break-words text-brand-muted">{business.industry}</dd></div>
    <div><dt className="font-semibold">{t("Town / postcode")}</dt><dd className="mt-1 break-words text-brand-muted">{business.location || t('Not provided')}</dd></div>
    <div className="sm:col-span-2"><dt className="font-semibold">{t("Enquiry")}</dt><dd className="mt-1 break-words text-brand-muted">{t(business.offer.replace(/^Business improvement enquiry: /, ''))}</dd></div>
  </dl>
}
