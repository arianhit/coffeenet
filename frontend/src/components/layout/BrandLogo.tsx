import { useLanguage } from '../../i18n/LanguageProvider'
import { Link } from 'react-router'
import { siteConfig } from '../../config/site'

type BrandLogoProps = {
  inverse?: boolean
  prominent?: boolean
}

export default function BrandLogo({ inverse = false, prominent = false }: BrandLogoProps) {
  const { t } = useLanguage();
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-3 rounded-xl" aria-label={t(`${siteConfig.name} home`)}>
      <img
        src={inverse ? '/brand/coffeenet-mark-inverse.svg' : '/brand/coffeenet-mark.svg'}
        alt=""
        aria-hidden="true"
        width={64}
        height={64}
        className={prominent ? 'h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20 xl:h-[5.5rem] xl:w-[5.5rem]' : 'h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14'}
      />
      <span>
        <span className={`block font-black tracking-[-0.045em] ${prominent ? 'text-xl sm:text-2xl xl:text-[1.7rem]' : 'text-lg sm:text-xl'} ${inverse ? 'text-white' : 'text-brand-navy'}`}>
          {t(siteConfig.wordmark)}
        </span>
        {prominent && <span className="mt-1 block text-[9px] font-semibold tracking-[0.09em] text-brand-muted sm:text-[10px]">{t("BUSINESS IMPROVEMENT")}</span>}
      </span>
    </Link>
  )
}
