import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n/I18nContext'
import type { TKey } from '../i18n'

// Supabase auth error codes -> message keys; anything else shows error.generic.
const AUTH_ERRORS: Record<string, TKey> = {
  invalid_credentials: 'auth.err.invalidCredentials',
  user_already_exists: 'auth.err.userExists',
  email_exists: 'auth.err.userExists',
  weak_password: 'auth.err.weakPassword',
  email_not_confirmed: 'auth.err.emailNotConfirmed',
  email_address_invalid: 'auth.err.invalidEmail',
  validation_failed: 'auth.err.invalidEmail',
  over_request_rate_limit: 'auth.err.rateLimited',
  over_email_send_rate_limit: 'auth.err.rateLimited',
  signup_disabled: 'auth.err.signupDisabled',
}

export default function LoginPage() {
  const { signIn, signUp } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location })?.from?.pathname ?? '/play/online'

  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmMessage, setConfirmMessage] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setConfirmMessage(false)
    setSubmitting(true)

    if (mode === 'signIn') {
      const { error } = await signIn(email, password)
      setSubmitting(false)
      if (error) setError(error)
      else navigate(from, { replace: true })
    } else {
      const { error, needsEmailConfirm } = await signUp(email, password)
      setSubmitting(false)
      if (error) setError(error)
      else if (needsEmailConfirm) setConfirmMessage(true)
      else navigate(from, { replace: true })
    }
  }

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-56px)] p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-[var(--panel)] border border-[var(--border)] rounded-xl p-6 space-y-4"
      >
        <h1 className="text-xl font-bold text-[var(--text-primary)] text-center">
          {mode === 'signIn' ? t('auth.signInTitle') : t('auth.createAccount')}
        </h1>

        <div className="space-y-3">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder={t('auth.email')}
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--panel-alt)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            placeholder={t('auth.password')}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--panel-alt)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        {error && <p className="text-[var(--danger)] text-sm">{t(AUTH_ERRORS[error] ?? 'error.generic')}</p>}
        {confirmMessage && <p className="text-[var(--success)] text-sm">{t('auth.checkEmail')}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {submitting ? t('auth.pleaseWait') : mode === 'signIn' ? t('auth.signInTitle') : t('auth.signUpButton')}
        </button>

        <button
          type="button"
          onClick={() => { setMode(m => m === 'signIn' ? 'signUp' : 'signIn'); setError(null); setConfirmMessage(false) }}
          className="w-full text-[var(--text-secondary)] text-sm hover:text-[var(--text-primary)] transition-colors"
        >
          {mode === 'signIn' ? t('auth.noAccount') : t('auth.haveAccount')}
        </button>
      </form>
    </div>
  )
}
