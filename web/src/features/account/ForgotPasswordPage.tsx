import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Honeypot } from '@/components/ui/Honeypot'
import { LocalizedLink } from '@/lib/locale'
import { extractApiError, getFieldError, type FieldErrors } from './api-errors'
import { FieldErrorText, StatusAlert } from './form-utils'
import { useForgotPassword } from './hooks'
import { AuthCardLayout } from './components/AuthLayout'

export default function ForgotPasswordPage() {
  const { t } = useTranslation('account')
  const forgotPassword = useForgotPassword()

  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    try {
      await forgotPassword.mutateAsync({
        email: email.trim(),
        website,
      })
      setSent(true)
    } catch (error) {
      const parsed = extractApiError(error, t('login.invalidCredentials'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  const emailError = getFieldError(fieldErrors, 'email')

  return (
    <AuthCardLayout title={t('forgotPassword.title')} subtitle={t('forgotPassword.subtitle')}>
      {sent ? (
        <div className="space-y-5">
          <StatusAlert variant="success">{t('forgotPassword.success')}</StatusAlert>
          <LocalizedLink to="/account/login" className="button button--outline w-full">
            {t('forgotPassword.backToLogin')}
          </LocalizedLink>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="relative space-y-4">
          <Honeypot value={website} onChange={setWebsite} />

          {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-bold">
              {t('forgotPassword.email')}
            </label>
            <input
              id="forgot-email"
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

          <button
            type="submit"
            disabled={forgotPassword.isPending}
            className="button button--xl w-full"
          >
            {forgotPassword.isPending
              ? t('forgotPassword.submitting')
              : t('forgotPassword.submit')}
          </button>

          <p className="pt-2 text-center text-sm">
            <LocalizedLink
              to="/account/login"
              className="link-faded underline underline-offset-4"
            >
              {t('forgotPassword.backToLogin')}
            </LocalizedLink>
          </p>
        </form>
      )}
    </AuthCardLayout>
  )
}
