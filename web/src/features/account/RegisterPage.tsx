import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Honeypot } from '@/components/ui/Honeypot'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { extractApiError, getFieldError, type FieldErrors } from './api-errors'
import { FieldErrorText, safeRedirectPath, StatusAlert } from './form-utils'
import { useMe, useRegister } from './hooks'
import { AuthCardLayout } from './components/AuthLayout'

export default function RegisterPage() {
  const { t } = useTranslation('account')
  const { localizePath } = useLocale()
  const navigate = useNavigate()
  const location = useLocation()

  const { data: me, isLoading: meLoading } = useMe()
  const register = useRegister()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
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
      await register.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        password,
        password_confirmation: passwordConfirmation,
        website,
      })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const parsed = extractApiError(error, t('register.genericError'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  const nameError = getFieldError(fieldErrors, 'name')
  const emailError = getFieldError(fieldErrors, 'email')
  const phoneError = getFieldError(fieldErrors, 'phone')
  const passwordError = getFieldError(fieldErrors, 'password')
  const confirmError = getFieldError(fieldErrors, 'password_confirmation')

  return (
    <AuthCardLayout title={t('register.title')} subtitle={t('register.subtitle')}>
      <form noValidate onSubmit={handleSubmit} className="relative space-y-4">
        <Honeypot value={website} onChange={setWebsite} />

        {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-sm font-bold">
            {t('register.name')}
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(nameError)}
          />
          <FieldErrorText error={nameError} />
        </div>

        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-sm font-bold">
            {t('register.email')}
          </label>
          <input
            id="register-email"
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
          <label htmlFor="register-phone" className="mb-1.5 block text-sm font-bold">
            {t('register.phone')}
          </label>
          <input
            id="register-phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(phoneError)}
          />
          <FieldErrorText error={phoneError} />
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-sm font-bold">
            {t('register.password')}
          </label>
          <input
            id="register-password"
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
          <label htmlFor="register-password-confirm" className="mb-1.5 block text-sm font-bold">
            {t('register.passwordConfirmation')}
          </label>
          <input
            id="register-password-confirm"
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
          disabled={register.isPending}
          className="button button--xl w-full"
        >
          {register.isPending ? t('register.submitting') : t('register.submit')}
        </button>

        <p className="pt-2 text-center text-sm text-black/70">
          {t('register.hasAccount')}{' '}
          <LocalizedLink
            to="/account/login"
            className="font-bold text-black underline underline-offset-4"
          >
            {t('register.signIn')}
          </LocalizedLink>
        </p>
      </form>
    </AuthCardLayout>
  )
}
