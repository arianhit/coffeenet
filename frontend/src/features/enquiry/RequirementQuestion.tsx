import { useLanguage } from '../../i18n/LanguageProvider'
import { requirementOptions, type Requirements } from './estimate'

export default function RequirementQuestion({ index, value, onChange }: { index: number; value: Requirements; onChange: (value: Requirements) => void }) {
  const { t } = useLanguage();
  const keys = ['existing', 'pages', 'features', 'support'] as const
  const key = keys[index]
  function toggleFeature(feature: string, checked: boolean) {
    if (checked) return value.features.filter(item => item !== feature)
    if (feature === 'simple' || feature === 'unsure') return [feature]
    return [...value.features.filter(item => item !== 'simple' && item !== 'unsure'), feature]
  }
  return <div className="requirement-question">
    <p className="enquiry-hint">{t(key === 'features' ? '* Choose a simple website, ask us to help you choose, or select any extra features you need. Choosing an extra feature replaces the simple / help option.' : 'Choose the closest match. It’s fine if you’re still working things out.')}</p>
    <div className="requirement-options">{requirementOptions[index].map(option => {
      const checked = key === 'features' ? value.features.includes(option.value) : value[key] === option.value
      return <label key={option.value} className={checked ? 'is-selected' : ''}><input type={key === 'features' ? 'checkbox' : 'radio'} name={`requirement-${key}`} value={option.value} checked={checked} onChange={() => onChange(key === 'features' ? { ...value, features: toggleFeature(option.value, checked) } : { ...value, [key]: option.value })} /><span><strong>{t(option.label)}</strong><small>{t(option.hint)}</small></span></label>
    })}</div>
  </div>
}
