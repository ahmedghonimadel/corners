import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { User } from '@/lib/api/types'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { Seo } from '@/components/layout/Seo'
import { Honeypot } from '@/components/ui/Honeypot'
import { Pagination } from '@/components/ui/Pagination'
import { extractApiError, getFieldError, type FieldErrors } from './api-errors'
import { FieldErrorText, StatusAlert } from './form-utils'
import {
  useAccountOrders,
  useLogout,
  useUpdatePassword,
  useUpdateProfile,
} from './hooks'
import { RequireAuth } from './components/AuthLayout'

type AccountTab = 'orders' | 'profile' | 'password'

function OrdersPanel() {
  const { t } = useTranslation('account')
  const { locale } = useLocale()
  const [page, setPage] = useState(1)
  const { data, isLoading } = useAccountOrders(page)

  const orders = data?.data ?? []
  const meta = data?.meta

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="skeleton h-16 w-full" />
        <div className="skeleton h-16 w-full" />
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="rounded border border-black/10 p-10 text-center space-y-4">
        <p className="text-sm text-black/70">{t('account.orders.empty')}</p>
        <LocalizedLink to="/collections/all" className="button button--xl">
          {t('account.orders.shopNow')}
        </LocalizedLink>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="h4">{t('account.orders.title')}</h2>

      <div className="overflow-x-auto rounded border border-black/10">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-black/10 bg-neutral-50 text-xs uppercase tracking-wider text-black/60">
            <tr>
              <th className="px-4 py-3 text-start">{t('account.orders.orderNumber')}</th>
              <th className="px-4 py-3 text-start">{t('account.orders.date')}</th>
              <th className="px-4 py-3 text-start">{t('account.orders.status')}</th>
              <th className="px-4 py-3 text-end">{t('account.orders.total')}</th>
              <th className="px-4 py-3 text-end" />
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {orders.map((order) => (
              <tr key={order.number} className="hover:bg-neutral-50/60">
                <td className="px-4 py-3.5 font-bold">
                  <LocalizedLink
                    to={`/account/orders/${encodeURIComponent(order.number)}`}
                    className="underline underline-offset-4"
                  >
                    {order.number}
                  </LocalizedLink>
                </td>
                <td className="px-4 py-3.5 text-black/70">
                  {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
                    dateStyle: 'medium',
                  }).format(new Date(order.created_at))}
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-bold">
                    {t(`statuses.${order.status}`, { defaultValue: order.status })}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-end font-bold tabular-nums">
                  {formatMoney(order.total, locale)}
                </td>
                <td className="px-4 py-3.5 text-end">
                  <LocalizedLink
                    to={`/account/orders/${encodeURIComponent(order.number)}`}
                    className="link-faded text-xs font-bold underline underline-offset-4"
                  >
                    {t('account.orders.viewOrder')}
                  </LocalizedLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 ? (
        <Pagination
          currentPage={meta.current_page}
          lastPage={meta.last_page}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  )
}

function ProfilePanel({ user }: { user: User }) {
  const { t } = useTranslation('account')
  const updateProfile = useUpdateProfile()

  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [website, setWebsite] = useState('')
  const [saved, setSaved] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaved(false)
    setFormError(null)
    setFieldErrors({})

    try {
      await updateProfile.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        website,
      })
      setSaved(true)
    } catch (error) {
      const parsed = extractApiError(error, t('register.genericError'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="relative max-w-lg space-y-4 rounded border border-black/10 p-6"
    >
      <Honeypot value={website} onChange={setWebsite} />
      <h2 className="h4">{t('account.profile.title')}</h2>

      {saved ? <StatusAlert variant="success">{t('account.profile.saved')}</StatusAlert> : null}
      {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

      <div>
        <label htmlFor="profile-name" className="mb-1.5 block text-sm font-bold">
          {t('account.profile.name')}
        </label>
        <input
          id="profile-name"
          type="text"
          required
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <FieldErrorText error={getFieldError(fieldErrors, 'name')} />
      </div>

      <div>
        <label htmlFor="profile-email" className="mb-1.5 block text-sm font-bold">
          {t('account.profile.email')}
        </label>
        <input
          id="profile-email"
          type="email"
          dir="ltr"
          required
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <FieldErrorText error={getFieldError(fieldErrors, 'email')} />
      </div>

      <div>
        <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-bold">
          {t('account.profile.phone')}
        </label>
        <input
          id="profile-phone"
          type="tel"
          dir="ltr"
          className="input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <FieldErrorText error={getFieldError(fieldErrors, 'phone')} />
      </div>

      <button type="submit" disabled={updateProfile.isPending} className="button button--xl">
        {updateProfile.isPending ? t('account.profile.saving') : t('account.profile.save')}
      </button>
    </form>
  )
}

function PasswordPanel() {
  const { t } = useTranslation('account')
  const updatePassword = useUpdatePassword()

  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [website, setWebsite] = useState('')
  const [saved, setSaved] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaved(false)
    setFormError(null)
    setFieldErrors({})

    try {
      await updatePassword.mutateAsync({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
        website,
      })
      setCurrentPassword('')
      setPassword('')
      setPasswordConfirmation('')
      setSaved(true)
    } catch (error) {
      const parsed = extractApiError(error, t('register.genericError'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="relative max-w-lg space-y-4 rounded border border-black/10 p-6"
    >
      <Honeypot value={website} onChange={setWebsite} />
      <h2 className="h4">{t('account.password.title')}</h2>

      {saved ? <StatusAlert variant="success">{t('account.password.saved')}</StatusAlert> : null}
      {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

      <div>
        <label htmlFor="current-password" className="mb-1.5 block text-sm font-bold">
          {t('account.password.current')}
        </label>
        <input
          id="current-password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          className="input"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <FieldErrorText error={getFieldError(fieldErrors, 'current_password')} />
      </div>

      <div>
        <label htmlFor="new-password" className="mb-1.5 block text-sm font-bold">
          {t('account.password.new')}
        </label>
        <input
          id="new-password"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          required
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FieldErrorText error={getFieldError(fieldErrors, 'password')} />
      </div>

      <div>
        <label htmlFor="confirm-new-password" className="mb-1.5 block text-sm font-bold">
          {t('account.password.confirm')}
        </label>
        <input
          id="confirm-new-password"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          required
          className="input"
          value={passwordConfirmation}
          onChange={(e) => setPasswordConfirmation(e.target.value)}
        />
        <FieldErrorText error={getFieldError(fieldErrors, 'password_confirmation')} />
      </div>

      <button type="submit" disabled={updatePassword.isPending} className="button button--xl">
        {updatePassword.isPending ? t('account.password.saving') : t('account.password.save')}
      </button>
    </form>
  )
}

function AccountContent({ user }: { user: User }) {
  const { t } = useTranslation('account')
  const { localizePath } = useLocale()
  const navigate = useNavigate()
  const logout = useLogout()
  const [activeTab, setActiveTab] = useState<AccountTab>('orders')

  const isStaff =
    user.permissions.length > 0 || user.roles.some((role) => role !== 'customer')

  const handleLogout = async () => {
    await logout.mutateAsync()
    navigate(localizePath('/account/login'), { replace: true })
  }

  return (
    <>
      <Seo title={t('account.title')} noIndex />
      <section className="section">
        <div className="container container--narrow space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
            <div>
              <h1 className="h1">{t('account.title')}</h1>
              <p className="mt-1 text-sm text-black/70">
                {t('account.welcome', { name: user.name })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {isStaff ? (
                <LocalizedLink to="/admin" className="button button--sm button--secondary">
                  {t('account.adminLink')}
                </LocalizedLink>
              ) : null}
              <button
                type="button"
                onClick={handleLogout}
                disabled={logout.isPending}
                className="button button--sm button--outline"
              >
                {t('account.logout')}
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label={t('account.title')}
            className="flex flex-wrap gap-2 border-b border-black/10 pb-3"
          >
            {(['orders', 'profile', 'password'] as const).map((tab) => {
              const selected = activeTab === tab
              return (
                <button
                  key={tab}
                  id={`account-tab-${tab}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`account-panel-${tab}`}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded px-4 py-2 text-sm font-bold transition ${
                    selected
                      ? 'bg-black text-white'
                      : 'bg-black/5 text-black/75 hover:bg-black/10'
                  }`}
                >
                  {t(`account.tabs.${tab}`)}
                </button>
              )
            })}
          </div>

          <div
            role="tabpanel"
            id={`account-panel-${activeTab}`}
            aria-labelledby={`account-tab-${activeTab}`}
          >
            {activeTab === 'orders' ? <OrdersPanel /> : null}
            {activeTab === 'profile' ? <ProfilePanel user={user} /> : null}
            {activeTab === 'password' ? <PasswordPanel /> : null}
          </div>
        </div>
      </section>
    </>
  )
}

export default function AccountPage() {
  return <RequireAuth>{(user) => <AccountContent user={user} />}</RequireAuth>
}
