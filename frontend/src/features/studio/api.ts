import type { Business } from './model'
import type { Language } from '../../i18n/LanguageProvider'

export async function responseError(response: Response): Promise<Error> {
  if (response.status === 429) return new Error('A few too many requests. Please wait a minute and try again.')
  if (response.status >= 500) return new Error('The service is temporarily unavailable. Please try again shortly.')
  try {
    const problem = await response.json()
    const messages = problem.errors && Object.values(problem.errors).flat()
    if (messages?.length) return new Error(messages.join(' '))
    if (typeof problem.detail === 'string' && problem.detail.length < 500) return new Error(problem.detail)
  } catch { /* A proxy may return a non-JSON error. */ }
  return new Error('We couldn’t complete that request. Please try again.')
}

export async function downloadBrochure(business: Business, language: Language = 'en') {
  if (language === 'fa') return (await import('./persianBrochure')).downloadPersianBrochure(business)
  const response = await fetch('/api/brochures', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/pdf' },
    body: JSON.stringify(business), signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw await responseError(response)
  if (!response.headers.get('Content-Type')?.includes('application/pdf')) throw new Error('The brochure service is unavailable. Please try again shortly.')
  const url = URL.createObjectURL(await response.blob())
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${business.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 70) || 'business'}-brochure.pdf`
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
