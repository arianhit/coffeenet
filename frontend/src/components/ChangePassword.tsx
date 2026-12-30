import { useLanguage } from '../i18n/LanguageProvider'
import { useState, type FormEvent } from 'react'
import { responseError } from '../features/studio/api'

export default function ChangePassword({ csrfToken, onChanged }: { csrfToken: string; onChanged: () => void }) {
  const { t } = useLanguage();
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault(); setError('')
    if (password !== confirm) { setError('The new passwords do not match.'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/auth/password', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrfToken }, body: JSON.stringify({ currentPassword: current, newPassword: password, confirmPassword: confirm }), signal: AbortSignal.timeout(15000) })
      if (!response.ok) {
        if (response.status === 429) throw new Error('Too many attempts. Please try again in five minutes.')
        if (response.status === 401) throw new Error('Your session expired. Please sign in again.')
        throw await responseError(response)
      }
      setCurrent(''); setPassword(''); setConfirm(''); onChanged()
    } catch (error) { setError(error instanceof Error ? error.message : 'Couldn’t change your password.') }
    finally { setBusy(false) }
  }

  return <form onSubmit={submit} className="card mt-6 max-w-lg p-6" aria-label={t("Change password")}>
    <h2 className="text-2xl">{t("Change your password")}</h2>
    <p className="mt-3 text-sm leading-7 text-brand-muted">{t("Use at least 8 characters. After saving, all signed-in sessions will end. Your username stays the same.")}</p>
    <fieldset disabled={busy} className="mt-5 space-y-5">
      <label className="studio-label">{t("Current password")}<input type="password" required maxLength={512} autoComplete="current-password" className="review-input" value={current} onChange={event => setCurrent(event.target.value)} /></label>
      <label className="studio-label">{t("New password")}<input type="password" required minLength={8} maxLength={512} autoComplete="new-password" className="review-input" value={password} onChange={event => setPassword(event.target.value)} /></label>
      <label className="studio-label">{t("Confirm new password")}<input type="password" required minLength={8} maxLength={512} autoComplete="new-password" className="review-input" value={confirm} onChange={event => setConfirm(event.target.value)} /></label>
      {error && <p role="alert" className="text-sm text-brand-orange-dark">{t(error)}</p>}
      <button className="studio-primary w-full">{t(busy ? 'Saving…' : 'Save new password')}</button>
    </fieldset>
  </form>
}

