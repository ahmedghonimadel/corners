import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings } from '@/lib/queries/storefront'
import { Seo } from '@/components/layout/Seo'
import { Honeypot } from '@/components/ui/Honeypot'
import { extractApiError, getFieldError, type FieldErrors } from '@/features/account/api-errors'
import { FieldErrorText, StatusAlert } from '@/features/account/form-utils'
import { useSubmitForm } from './hooks'

export default function ContactPage() {
  const { t } = useTranslation('content')
  const { data: settings } = useSettings()
  const submitContact = useSubmitForm('contact')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(false)
    setFormError(null)
    setFieldErrors({})

    try {
      await submitContact.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        message: message.trim(),
        payload: { message: message.trim() },
        website,
      })
      setName('')
      setEmail('')
      setPhone('')
      setMessage('')
      setSubmitted(true)
    } catch (error) {
      const parsed = extractApiError(error, t('contact.error'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  const contact = settings?.contact

  return (
    <>
      <Seo title={t('contact.eyebrow')} />
      <section className="section section-full">
        <div className="container">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            {/* Left Intro & Contact Info (41.67% on desktop like reference) */}
            <div className="space-y-8 lg:col-span-5">
              <div className="prose space-y-2">
                <p className="bold text-sm uppercase tracking-wider text-black/70">
                  {t('contact.eyebrow')}
                </p>
                <h1 className="h2">{t('contact.heading')}</h1>
              </div>

              {contact ? (
                <div className="space-y-4 border-t border-black/10 pt-6 text-sm">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('contact.infoTitle')}
                  </h2>
                  {contact.email ? (
                    <div>
                      <p className="text-xs text-black/60">{t('contact.emailLabel')}</p>
                      <a
                        href={`mailto:${contact.email}`}
                        className="font-bold underline underline-offset-4"
                      >
                        {contact.email}
                      </a>
                    </div>
                  ) : null}
                  {contact.phone ? (
                    <div>
                      <p className="text-xs text-black/60">{t('contact.phoneLabel')}</p>
                      <a href={`tel:${contact.phone}`} dir="ltr" className="font-bold">
                        {contact.phone}
                      </a>
                    </div>
                  ) : null}
                  {contact.whatsapp ? (
                    <div>
                      <p className="text-xs text-black/60">{t('contact.whatsappLabel')}</p>
                      <a
                        href={`https://wa.me/${contact.whatsapp.replace(/[^\d]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="font-bold underline underline-offset-4"
                      >
                        {contact.whatsapp}
                      </a>
                    </div>
                  ) : null}
                  {contact.address ? (
                    <div>
                      <p className="text-xs text-black/60">{t('contact.addressLabel')}</p>
                      <p className="font-medium text-black/80">{contact.address}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Right Contact Form (58.33% on desktop like reference) */}
            <div className="lg:col-span-7">
              <div className="contact-form rounded border border-black/10 bg-[rgb(var(--footer-background))] p-6 sm:p-10">
                {submitted ? (
                  <div className="mb-6">
                    <StatusAlert variant="success">{t('contact.success')}</StatusAlert>
                  </div>
                ) : null}

                <form noValidate onSubmit={handleSubmit} className="relative space-y-5">
                  <Honeypot value={website} onChange={setWebsite} />

                  {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="mb-1.5 block text-sm font-bold">
                        {t('contact.name')} *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        autoComplete="name"
                        required
                        className="input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <FieldErrorText error={getFieldError(fieldErrors, 'name')} />
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="mb-1.5 block text-sm font-bold">
                        {t('contact.email')} *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        dir="ltr"
                        autoComplete="email"
                        required
                        className="input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <FieldErrorText error={getFieldError(fieldErrors, 'email')} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-phone" className="mb-1.5 block text-sm font-bold">
                      {t('contact.phone')}
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      dir="ltr"
                      autoComplete="tel"
                      className="input"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                    <FieldErrorText error={getFieldError(fieldErrors, 'phone')} />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="mb-1.5 block text-sm font-bold">
                      {t('contact.message')} *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      className="textarea"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                    <FieldErrorText
                      error={getFieldError(fieldErrors, 'message', 'payload.message')}
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={submitContact.isPending}
                      className="button button--xl"
                    >
                      {submitContact.isPending ? t('contact.submitting') : t('contact.submit')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
