import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Language = 'en' | 'fa'
export const languageStorageKey = 'coffeenet-language'
const LanguageContext = createContext({ language: 'en' as Language, loading: false, error: '', setLanguage: (_language: Language) => {}, t: <T,>(value: T): T => value })
const normalise = (value: string) => value.replace(/\s+/g, ' ').trim()
const dictionary = new Map<string, string>()
let dictionaryPromise: Promise<void> | undefined
function loadPersian() {
  return dictionaryPromise ??= Promise.all([import('./fa'), import('./fa-details')]).then(([main, details]) => {
    for (const [key, value] of Object.entries({ ...main.fa, ...details.faDetails })) dictionary.set(normalise(key).toLowerCase(), value)
  }).catch(error => { dictionaryPromise = undefined; throw error })
}
const persianDigits = (text: string) => text.replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)])
const dateWords: Record<string, string> = { Jan:'ژانویه',Feb:'فوریه',Mar:'مارس',Apr:'آوریل',May:'مه',Jun:'ژوئن',Jul:'ژوئیه',Aug:'اوت',Sep:'سپتامبر',Oct:'اکتبر',Nov:'نوامبر',Dec:'دسامبر',Mon:'دوشنبه',Tue:'سه‌شنبه',Wed:'چهارشنبه',Thu:'پنجشنبه',Fri:'جمعه',Sat:'شنبه',Sun:'یکشنبه' }

export function translate<T>(value: T, language: Language): T {
  if (language !== 'fa' || typeof value !== 'string') return value
  const key = normalise(value)
  let translated = dictionary.get(key.toLowerCase())
  const price = key.match(/^(From )?£([\d,.]+)(\/month)?$/)
  if (!translated && price) translated = `${price[1] ? 'از ' : ''}${persianDigits(price[2])} پوند${price[3] ? ' در ماه' : ''}`
  const required = key.match(/^Please add your (.+)\.$/)
  if (!translated && required) translated = `لطفاً ${dictionary.get(required[1].toLowerCase()) ?? required[1]} را وارد کنید.`
  const length = key.match(/^Use no more than (\d+) characters\.$/)
  if (!translated && length) translated = `حداکثر ${persianDigits(length[1])} نویسه وارد کنید.`
  const fieldLimit = key.match(/^(\w+) must (be provided and )?be no longer than (\d+) characters\.$/)
  if (!translated && fieldLimit) {
    const names: Record<string, string> = { name:'نام', industry:'حوزه فعالیت', offer:'معرفی خدمات', location:'موقعیت', services:'خدمات', contact:'اطلاعات تماس' }
    translated = `${names[fieldLimit[1]] ?? dictionary.get(fieldLimit[1]) ?? 'این قسمت'} ${fieldLimit[2] ? 'لازم است و ' : ''}باید حداکثر ${persianDigits(fieldLimit[3])} نویسه باشد.`
  }
  const basket = key.match(/^Your basket, (\d+) items?$/)
  if (!translated && basket) translated = `سبد شما، ${persianDigits(basket[1])} قلم`
  const customise = key.match(/^Customise (.+)$/)
  if (!translated && customise) translated = `انتخاب جزئیات ${dictionary.get(customise[1].toLowerCase()) ?? customise[1]}`
  const slots = key.match(/^Add (\d+) available slots$/)
  if (!translated && slots) translated = `افزودن ${persianDigits(slots[1])} زمان آزاد`
  const batch = key.match(/^(\d+) times added\. (\d+) identical existing times kept\. Customers can book the available slots now\.$/)
  if (!translated && batch) translated = `${persianDigits(batch[1])} زمان اضافه شد. ${persianDigits(batch[2])} زمان یکسانِ موجود حفظ شد. مشتریان اکنون می‌توانند زمان‌های آزاد را رزرو کنند.`
  const contact = key.match(/^Add your (email address|phone number) so we can get back to you\.$/)
  if (!translated && contact) translated = `لطفاً ${dictionary.get(contact[1])} خود را بنویسید تا بتوانیم پاسخ دهیم.`
  const control = key.match(/^(Remove specific date|Remove start time|Remove|Decrease quantity for|Increase quantity for|Quantity for|Remove from basket) (.+)$/)
  if (!translated && control) {
    const actions: Record<string, string> = { 'Remove specific date':'حذف تاریخ', 'Remove start time':'حذف ساعت شروع', Remove:'حذف', 'Decrease quantity for':'کاهش تعداد', 'Increase quantity for':'افزایش تعداد', 'Quantity for':'تعداد', 'Remove from basket':'حذف از سبد' }
    translated = `${actions[control[1]]} ${dictionary.get(control[2].toLowerCase()) ?? persianDigits(control[2])}`
  }
  // Only known date formats are tokenised; visitors' names and free text are untouched.
  if (!translated && /\d/.test(key) && /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.test(key)) {
    translated = persianDigits(key.replace(/[A-Za-z]+/g, word => dateWords[word] ?? dictionary.get(word.toLowerCase()) ?? word))
  }
  if (!translated && /(?:\n| · |, )/.test(value)) {
    const parts = value.trim().split(/(\n| · |, )/)
    const words = parts.filter(part => !/^(\n| · |, )$/.test(part))
    if (words.some(part => dictionary.has(normalise(part).toLowerCase())) && words.every(part => dictionary.has(normalise(part).toLowerCase()) || !/[A-Za-z]/.test(part))) {
      translated = parts.map(part => dictionary.get(normalise(part).toLowerCase()) ?? part).join('')
    }
  }
  if (!translated && key.includes('. ')) {
    const sentences = key.split(/(?<=\.)\s+(?=[A-Z])/)
    if (sentences.length > 1) {
      const converted = sentences.map(sentence => translate(sentence, language))
      if (converted.every((sentence, index) => sentence !== sentences[index] || !/[A-Za-z]/.test(sentence))) translated = converted.join(' ')
    }
  }
  if (!translated) return value
  // Inline spaces still separate translated text from links and user-entered values.
  return (value.match(/^\s*/)?.[0] + translated + value.match(/\s*$/)?.[0]) as T
}

export function normaliseDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) - (digit >= '۰' ? 0x6f0 : 0x660)))
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // English first matches pre-rendered HTML; saved preferences apply after hydration.
  const [language, setLanguageState] = useState<Language>('en')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const setLanguage = useCallback((next: Language) => {
    const request = ++generation.current
    setError('')
    function apply() {
      if (request !== generation.current) return
      setLanguageState(next)
      setLoading(false)
      try { localStorage.setItem(languageStorageKey, next) } catch { /* The current page still switches. */ }
    }
    if (next === 'en') { apply(); return }
    setLoading(true)
    void loadPersian().then(apply).catch(() => {
      if (request !== generation.current) return
      setLoading(false)
      setError('بارگیری زبان فارسی ممکن نشد. لطفاً دوباره تلاش کنید.')
    })
  }, [])
  useEffect(() => {
    try { if (localStorage.getItem(languageStorageKey) === 'fa') setLanguage('fa') } catch { /* Storage can be disabled. */ }
  }, [setLanguage])
  useEffect(() => {
    document.documentElement.lang = language === 'fa' ? 'fa-IR' : 'en-GB'
    document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr'
  }, [language])
  const t = useCallback(<T,>(value: T): T => translate(value, language), [language])
  useEffect(() => {
    const controls = () => document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea')
    controls().forEach(control => control.setCustomValidity(''))
    if (language !== 'fa') return
    function invalid(event: Event) {
      const control = event.target
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return
      const validity = control.validity
      control.setCustomValidity(validity.valueMissing ? 'لطفاً این قسمت را تکمیل کنید.' : validity.typeMismatch ? 'لطفاً مقدار معتبری وارد کنید.' : validity.patternMismatch ? 'لطفاً مقدار را با قالب درست وارد کنید.' : 'مقدار واردشده معتبر نیست. لطفاً بررسی کنید.')
    }
    function clear(event: Event) {
      const control = event.target
      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement) control.setCustomValidity('')
    }
    document.addEventListener('invalid', invalid, true)
    document.addEventListener('input', clear, true)
    document.addEventListener('change', clear, true)
    return () => {
      document.removeEventListener('invalid', invalid, true)
      document.removeEventListener('input', clear, true)
      document.removeEventListener('change', clear, true)
    }
  }, [language])
  return <LanguageContext.Provider value={{ language, loading, error, setLanguage, t }}>{children}</LanguageContext.Provider>
}

export function useLanguage() { return useContext(LanguageContext) }
