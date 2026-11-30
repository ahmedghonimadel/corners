import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Honeypot } from '@/components/ui/Honeypot'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { extractApiError, getFieldError, type FieldErrors } from './api-errors'
import { FieldErrorText, safeRedirectPath, StatusAlert } from './form-utils'
import { useLogin, useMe } from './hooks'
import { AuthCardLayout } from './components/AuthLayout'

export default function LoginPage() {
  const { t } = useTranslation('account')
  const { localizePath } = useLocale()
  const navigate = useNavigate()
  const location = useLocation()

  const { data: me, isLoading: meLoading } = useMe()
  const login = useLogin()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [website, setWebsite] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const redirectParam = new URLSearchParams(location.search).get('redirect')
  const stateFrom = (location.state as { from?: string } | null)?.from
  const redirectTo = localizePath(
    safeRedirectPath(redirectParam) ?? safeRedirectPath(stateFrom) ?? '/account',
  )

  if (!meLoading && me) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    try {
      await login.mutateAsync({
        email: email.trim(),
        password,
        remember,
        website,
      })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const parsed = extractApiError(error, t('login.invalidCredentials'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(
        parsed.status === 401
          ? parsed.message || t('login.invalidCredentials')
          : parsed.message,
      )
    }
  }

  const emailError = getFieldError(fieldErrors, 'email')
  const passwordError = getFieldError(fieldErrors, 'password')

  return (
    <AuthCardLayout title={t('login.title')} subtitle={t('login.subtitle')}>
      <form noValidate onSubmit={handleSubmit} className="relative space-y-4">
        <Honeypot value={website} onChange={setWebsite} />

        {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-bold">
            {t('login.email')}
          </label>
          <input
            id="login-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(emailError)}
          />
          <FieldErrorText error={emailError} />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-sm font-bold">
              {t('login.password')}
            </label>
            <LocalizedLink
              to="/account/forgot-password"
              className="link-faded text-xs underline underline-offset-4"
            >
              {t('login.forgotPassword')}
            </LocalizedLink>
          </div>
          <input
            id="login-password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            required
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(passwordError)}
          />
          <FieldErrorText error={passwordError} />
        </div>

        <label className="flex items-center gap-2 text-sm text-black/80">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded border-black/30 accent-black"
          />
          <span>{t('login.remember')}</span>
        </label>

        <button
          type="submit"
          disabled={login.isPending}
          className="button button--xl w-full"
        >
          {login.isPending ? t('login.submitting') : t('login.submit')}
        </button>

        <p className="pt-2 text-center text-sm text-black/70">
          {t('login.noAccount')}{' '}
          <LocalizedLink
            to="/account/register"
            className="font-bold text-black underline underline-offset-4"
          >
            {t('login.createAccount')}
          </LocalizedLink>
        </p>
      </form>
    </AuthCardLayout>
  )
}
