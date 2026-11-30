import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Seo } from '@/components/layout/Seo'
import { Honeypot } from '@/components/ui/Honeypot'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { useCart } from '@/features/cart/hooks'
import { calculateShippingAmount, ORDER_NOTE_STORAGE_KEY } from '@/features/cart/constants'
import { useMe } from '@/features/account/hooks'
import { extractApiError, getFieldError, type FieldErrors } from '@/features/account/api-errors'
import { FieldErrorText, StatusAlert } from '@/features/account/form-utils'
import { UAE_EMIRATES, useCheckout } from './hooks'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function readSavedNote(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.sessionStorage.getItem(ORDER_NOTE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function CheckoutPage() {
  const { t } = useTranslation('cart')
  const { locale, localizePath } = useLocale()
  const navigate = useNavigate()

  const { data: cart, isLoading: cartLoading } = useCart()
  const { data: me } = useMe()
  const checkout = useCheckout()

  const [emailInput, setEmailInput] = useState<string | null>(null)
  const [phoneInput, setPhoneInput] = useState<string | null>(null)
  const [fullNameInput, setFullNameInput] = useState<string | null>(null)
  const [emirate, setEmirate] = useState('')
  const [city, setCity] = useState('')
  const [addressLine1, setAddressLine1] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [notes, setNotes] = useState(readSavedNote)
  const [website, setWebsite] = useState('')

  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const email = emailInput ?? me?.email ?? ''
  const phone = phoneInput ?? me?.phone ?? ''
  const fullName = fullNameInput ?? me?.name ?? ''

  const items = cart?.items ?? []
  const subtotal = cart?.subtotal ?? { amount: 0, currency: 'AED' as const }
  const shippingAmount = calculateShippingAmount(subtotal.amount)
  const totalAmount = subtotal.amount + shippingAmount

  const validateClient = (): FieldErrors => {
    const errors: FieldErrors = {}
    if (!email.trim() || !EMAIL_RE.test(email.trim())) {
      errors.email = [t('checkout.validation.emailRequired')]
    }
    if (!phone.trim()) {
      errors.phone = [t('checkout.validation.phoneRequired')]
    }
    if (!fullName.trim()) {
      errors['shipping_address.full_name'] = [t('checkout.validation.fullNameRequired')]
    }
    if (!emirate.trim()) {
      errors['shipping_address.emirate'] = [t('checkout.validation.emirateRequired')]
    }
    if (!city.trim()) {
      errors['shipping_address.city'] = [t('checkout.validation.cityRequired')]
    }
    if (!addressLine1.trim()) {
      errors['shipping_address.address_line1'] = [t('checkout.validation.addressRequired')]
    }
    return errors
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)

    const clientErrors = validateClient()
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError(t('checkout.genericError'))
      return
    }

    setFieldErrors({})

    try {
      const order = await checkout.mutateAsync({
        email: email.trim(),
        phone: phone.trim(),
        payment_method: 'cod',
        shipping_address: {
          full_name: fullName.trim(),
          emirate: emirate.trim(),
          city: city.trim(),
          address_line1: addressLine1.trim(),
          ...(addressLine2.trim() ? { address_line2: addressLine2.trim() } : {}),
        },
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        website,
      })

      navigate(localizePath(`/checkout/thank-you/${encodeURIComponent(order.number)}`), {
        replace: true,
        state: { order },
      })
    } catch (error) {
      const parsed = extractApiError(error, t('checkout.genericError'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  const emailError = getFieldError(fieldErrors, 'email')
  const phoneError = getFieldError(fieldErrors, 'phone')
  const fullNameError = getFieldError(fieldErrors, 'shipping_address.full_name', 'full_name')
  const emirateError = getFieldError(fieldErrors, 'shipping_address.emirate', 'emirate')
  const cityError = getFieldError(fieldErrors, 'shipping_address.city', 'city')
  const addressError = getFieldError(
    fieldErrors,
    'shipping_address.address_line1',
    'shipping_address.address',
    'address_line1',
    'address',
  )
  const addressLine2Error = getFieldError(
    fieldErrors,
    'shipping_address.address_line2',
    'address_line2',
  )
  const notesError = getFieldError(fieldErrors, 'notes')

  return (
    <>
      <Seo title={t('checkout.title')} noIndex />
      <section className="section">
        <div className="container">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
            <h1 className="h1">{t('checkout.title')}</h1>
            <LocalizedLink
              to="/cart"
              className="link-faded text-sm underline underline-offset-4"
            >
              {t('checkout.backToCart')}
            </LocalizedLink>
          </div>

          {cartLoading ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="skeleton h-48 w-full" />
                <div className="skeleton h-64 w-full" />
              </div>
              <div className="skeleton h-72 w-full lg:col-span-5" />
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state py-16">
              <p className="h4">{t('checkout.emptyCart')}</p>
              <LocalizedLink to="/collections/all" className="button button--xl">
                {t('page.continueShopping')}
              </LocalizedLink>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={handleSubmit}
              className="relative grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start"
            >
              <Honeypot value={website} onChange={setWebsite} />

              {/* Checkout Form Fields */}
              <div className="space-y-8 lg:col-span-7">
                {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

                {/* Contact Information */}
                <fieldset className="space-y-4 rounded border border-black/10 p-6">
                  <legend className="px-2 font-heading text-xl">
                    {t('checkout.contactSection')}
                  </legend>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="checkout-email" className="mb-1.5 block text-sm font-bold">
                        {t('checkout.email')} *
                      </label>
                      <input
                        id="checkout-email"
                        type="email"
                        dir="ltr"
                        autoComplete="email"
                        required
                        className="input"
                        value={email}
                        onChange={(e) => setEmailInput(e.target.value)}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? 'checkout-email-error' : undefined}
                      />
                      <FieldErrorText id="checkout-email-error" error={emailError} />
                    </div>

                    <div>
                      <label htmlFor="checkout-phone" className="mb-1.5 block text-sm font-bold">
                        {t('checkout.phone')} *
                      </label>
                      <input
                        id="checkout-phone"
                        type="tel"
                        dir="ltr"
                        autoComplete="tel"
                        required
                        className="input"
                        value={phone}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        aria-invalid={Boolean(phoneError)}
                        aria-describedby={phoneError ? 'checkout-phone-error' : undefined}
                      />
                      <FieldErrorText id="checkout-phone-error" error={phoneError} />
                    </div>
                  </div>
                </fieldset>

                {/* Shipping Address */}
                <fieldset className="space-y-4 rounded border border-black/10 p-6">
                  <legend className="px-2 font-heading text-xl">
                    {t('checkout.shippingSection')}
                  </legend>

                  <div>
                    <label htmlFor="checkout-full-name" className="mb-1.5 block text-sm font-bold">
                      {t('checkout.fullName')} *
                    </label>
                    <input
                      id="checkout-full-name"
                      type="text"
                      autoComplete="name"
                      required
                      className="input"
                      value={fullName}
                      onChange={(e) => setFullNameInput(e.target.value)}
                      aria-invalid={Boolean(fullNameError)}
                      aria-describedby={fullNameError ? 'checkout-fullname-error' : undefined}
                    />
                    <FieldErrorText id="checkout-fullname-error" error={fullNameError} />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="checkout-emirate" className="mb-1.5 block text-sm font-bold">
                        {t('checkout.emirate')} *
                      </label>
                      <select
                        id="checkout-emirate"
                        required
                        className="select"
                        value={emirate}
                        onChange={(e) => setEmirate(e.target.value)}
                        aria-invalid={Boolean(emirateError)}
                        aria-describedby={emirateError ? 'checkout-emirate-error' : undefined}
                      >
                        <option value="">{t('checkout.selectEmirate')}</option>
                        {UAE_EMIRATES.map((item) => (
                          <option key={item} value={item}>
                            {t(`checkout.emirates.${item}`)}
                          </option>
                        ))}
                      </select>
                      <FieldErrorText id="checkout-emirate-error" error={emirateError} />
                    </div>

                    <div>
                      <label htmlFor="checkout-city" className="mb-1.5 block text-sm font-bold">
                        {t('checkout.city')} *
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        autoComplete="address-level2"
                        required
                        className="input"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        aria-invalid={Boolean(cityError)}
                        aria-describedby={cityError ? 'checkout-city-error' : undefined}
                      />
                      <FieldErrorText id="checkout-city-error" error={cityError} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="checkout-address1" className="mb-1.5 block text-sm font-bold">
                      {t('checkout.addressLine1')} *
                    </label>
                    <input
                      id="checkout-address1"
                      type="text"
                      autoComplete="address-line1"
                      required
                      className="input"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      aria-invalid={Boolean(addressError)}
                      aria-describedby={addressError ? 'checkout-address1-error' : undefined}
                    />
                    <FieldErrorText id="checkout-address1-error" error={addressError} />
                  </div>

                  <div>
                    <label htmlFor="checkout-address2" className="mb-1.5 block text-sm font-bold">
                      {t('checkout.addressLine2')}
                    </label>
                    <input
                      id="checkout-address2"
                      type="text"
                      autoComplete="address-line2"
                      className="input"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      aria-invalid={Boolean(addressLine2Error)}
                    />
                    <FieldErrorText error={addressLine2Error} />
                  </div>
                </fieldset>

                {/* Order Notes */}
                <fieldset className="space-y-3 rounded border border-black/10 p-6">
                  <legend className="px-2 font-heading text-xl">
                    {t('checkout.notesSection')}
                  </legend>
                  <div>
                    <label htmlFor="checkout-notes" className="mb-1.5 block text-sm font-bold">
                      {t('checkout.notes')}
                    </label>
                    <textarea
                      id="checkout-notes"
                      className="textarea"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                    <FieldErrorText error={notesError} />
                  </div>
                </fieldset>

                {/* Payment Method (COD Only) */}
                <fieldset className="space-y-3 rounded border border-black/10 p-6">
                  <legend className="px-2 font-heading text-xl">
                    {t('checkout.paymentSection')}
                  </legend>
                  <label className="flex cursor-default items-start gap-3 rounded border border-black bg-[rgb(var(--footer-background))] p-4">
                    <input
                      type="radio"
                      name="payment_method"
                      value="cod"
                      checked
                      readOnly
                      className="mt-1 h-4 w-4 accent-black"
                    />
                    <div>
                      <p className="text-sm font-bold">{t('checkout.codTitle')}</p>
                      <p className="mt-0.5 text-xs text-black/70">
                        {t('checkout.codDescription')}
                      </p>
                    </div>
                  </label>
                </fieldset>
              </div>

              {/* Order Summary Sidebar */}
              <aside className="rounded border border-black/15 bg-neutral-50/70 p-6 lg:sticky lg:top-24 lg:col-span-5 lg:p-8">
                <h2 className="h4 mb-5 border-b border-black/10 pb-3">
                  {t('checkout.summaryTitle')}
                </h2>

                <ul className="divide-y divide-black/10">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded border border-black/10 bg-white">
                          {item.product.images[0] ? (
                            <img
                              src={item.product.images[0].url}
                              alt={item.product.images[0].alt || item.product.title}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{item.product.title}</p>
                          {item.variant?.title ? (
                            <p className="text-xs text-black/60">{item.variant.title}</p>
                          ) : null}
                          <p className="text-xs text-black/60">× {item.quantity}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-bold tabular-nums">
                        {formatMoney(item.line_total, locale)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2.5 border-t border-black/10 pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-black/70">{t('checkout.subtotal')}</span>
                    <span className="font-bold tabular-nums">
                      {formatMoney(subtotal, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-black/70">{t('checkout.shipping')}</span>
                    <span className="font-bold tabular-nums">
                      {shippingAmount === 0
                        ? t('checkout.free')
                        : formatMoney({ amount: shippingAmount, currency: 'AED' }, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-black/10 pt-3 text-base font-bold">
                    <span>{t('checkout.total')}</span>
                    <span className="tabular-nums">
                      {formatMoney({ amount: totalAmount, currency: 'AED' }, locale)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={checkout.isPending}
                  className="button button--xl mt-6 w-full"
                >
                  {checkout.isPending ? t('checkout.placingOrder') : t('checkout.placeOrder')}
                </button>
              </aside>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
