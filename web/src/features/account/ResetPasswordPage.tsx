import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Honeypot } from '@/components/ui/Honeypot'
import { LocalizedLink } from '@/lib/locale'
import { extractApiError, getFieldError, type FieldErrors } from './api-errors'
import { FieldErrorText, StatusAlert } from './form-utils'
import { useResetPassword } from './hooks'
import { AuthCardLayout } from './components/AuthLayout'

export default function ResetPasswordPage() {
  const { t } = useTranslation('account')
  const [searchParams] = useSearchParams()
  const resetPassword = useResetPassword()

  const token = searchParams.get('token') ?? ''
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [website, setWebsite] = useState('')
  const [done, setDone] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    try {
      await resetPassword.mutateAsync({
        token,
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        website,
      })
      setDone(true)
    } catch (error) {
      const parsed = extractApiError(error, t('resetPassword.missingToken'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  const emailError = getFieldError(fieldErrors, 'email')
  const passwordError = getFieldError(fieldErrors, 'password')
  const confirmError = getFieldError(fieldErrors, 'password_confirmation')

  return (
    <AuthCardLayout title={t('resetPassword.title')} subtitle={t('resetPassword.subtitle')}>
      {!token ? (
        <div className="space-y-5">
          <StatusAlert variant="error">{t('resetPassword.missingToken')}</StatusAlert>
          <LocalizedLink to="/account/forgot-password" className="button button--outline w-full">
            {t('forgotPassword.submit')}
          </LocalizedLink>
        </div>
      ) : done ? (
        <div className="space-y-5">
          <StatusAlert variant="success">{t('resetPassword.success')}</StatusAlert>
          <LocalizedLink to="/account/login" className="button button--xl w-full">
            {t('resetPassword.signIn')}
          </LocalizedLink>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="relative space-y-4">
          <Honeypot value={website} onChange={setWebsite} />

          {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

          <div>
            <label htmlFor="reset-email" className="mb-1.5 block text-sm font-bold">
              {t('resetPassword.email')}
            </label>
            <input
              id="reset-email"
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
            <label htmlFor="reset-password" className="mb-1.5 block text-sm font-bold">
              {t('resetPassword.password')}
            </label>
            <input
              id="reset-password"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              required
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(passwordError)}
            />
            <FieldErrorText error={passwordError} />
          </div>

          <div>
            <label htmlFor="reset-password-confirm" className="mb-1.5 block text-sm font-bold">
              {t('resetPassword.passwordConfirmation')}
            </label>
            <input
              id="reset-password-confirm"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              required
              className="input"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              aria-invalid={Boolean(confirmError)}
            />
            <FieldErrorText error={confirmError} />
          </div>

          <button
            type="submit"
            disabled={resetPassword.isPending}
            className="button button--xl w-full"
          >
            {resetPassword.isPending
              ? t('resetPassword.submitting')
              : t('resetPassword.submit')}
          </button>
        </form>
      )}
    </AuthCardLayout>
  )
}
