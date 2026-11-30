import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Honeypot } from '@/components/ui/Honeypot'
import { extractApiError, getFieldError, type FieldErrors } from '@/features/account/api-errors'
import { FieldErrorText, StatusAlert } from '@/features/account/form-utils'
import { useSubmitForm, type FormType } from '../hooks'

type ExtraFieldConfig = {
  key: string
  labelKey: string
  type?: 'text' | 'textarea' | 'url'
  required?: boolean
  dir?: 'ltr' | 'auto'
}

type StructuredFormProps = {
  formType: Exclude<FormType, 'contact' | 'newsletter'>
  titleKey: string
  successKey: string
  extraFields: ExtraFieldConfig[]
}

function StructuredContentForm({
  formType,
  titleKey,
  successKey,
  extraFields,
}: StructuredFormProps) {
  const { t } = useTranslation('content')
  const submitForm = useSubmitForm(formType)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [extraValues, setExtraValues] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(false)
    setFormError(null)
    setFieldErrors({})

    const cleanExtras: Record<string, string> = {}
    for (const field of extraFields) {
      const val = (extraValues[field.key] ?? '').trim()
      if (val) {
        cleanExtras[field.key] = val
      }
    }

    try {
      await submitForm.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...cleanExtras,
        payload: cleanExtras,
        website,
      })
      setName('')
      setEmail('')
      setPhone('')
      setExtraValues({})
      setSubmitted(true)
    } catch (error) {
      const parsed = extractApiError(error, t('forms.error'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  return (
    <div className="mt-10 rounded border border-black/10 bg-[rgb(var(--footer-background))] p-6 sm:p-8">
      <h2 className="h3 mb-6">{t(titleKey)}</h2>

      {submitted ? <StatusAlert variant="success">{t(successKey)}</StatusAlert> : null}

      <form noValidate onSubmit={handleSubmit} className="relative mt-4 space-y-4">
        <Honeypot value={website} onChange={setWebsite} />

        {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${formType}-name`} className="mb-1.5 block text-sm font-bold">
              {t('forms.name')} *
            </label>
            <input
              id={`${formType}-name`}
              type="text"
              required
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <FieldErrorText error={getFieldError(fieldErrors, 'name')} />
          </div>

          <div>
            <label htmlFor={`${formType}-email`} className="mb-1.5 block text-sm font-bold">
              {t('forms.email')} *
            </label>
            <input
              id={`${formType}-email`}
              type="email"
              dir="ltr"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FieldErrorText error={getFieldError(fieldErrors, 'email')} />
          </div>
        </div>

        <div>
          <label htmlFor={`${formType}-phone`} className="mb-1.5 block text-sm font-bold">
            {t('forms.phone')}
          </label>
          <input
            id={`${formType}-phone`}
            type="tel"
            dir="ltr"
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <FieldErrorText error={getFieldError(fieldErrors, 'phone')} />
        </div>

        {extraFields.map((field) => {
          const val = extraValues[field.key] ?? ''
          const error = getFieldError(fieldErrors, field.key, `payload.${field.key}`)
          const inputId = `${formType}-${field.key}`

          return (
            <div key={field.key}>
              <label htmlFor={inputId} className="mb-1.5 block text-sm font-bold">
                {t(field.labelKey)}
                {field.required ? ' *' : ''}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  id={inputId}
                  rows={4}
                  required={field.required}
                  className="textarea"
                  value={val}
                  onChange={(e) =>
                    setExtraValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                />
              ) : (
                <input
                  id={inputId}
                  type={field.type ?? 'text'}
                  dir={field.dir}
                  required={field.required}
                  className="input"
                  value={val}
                  onChange={(e) =>
                    setExtraValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                />
              )}
              <FieldErrorText error={error} />
            </div>
          )
        })}

        <button
          type="submit"
          disabled={submitForm.isPending}
          className="button button--xl"
        >
          {submitForm.isPending ? t('forms.submitting') : t('forms.submit')}
        </button>
      </form>
    </div>
  )
}

export function ComplaintForm() {
  return (
    <StructuredContentForm
      formType="complaint"
      titleKey="forms.complaint.title"
      successKey="forms.complaint.success"
      extraFields={[
        { key: 'order_number', labelKey: 'forms.complaint.orderNumber', dir: 'ltr' },
        { key: 'subject', labelKey: 'forms.complaint.subject', required: true },
        {
          key: 'details',
          labelKey: 'forms.complaint.details',
          type: 'textarea',
          required: true,
        },
      ]}
    />
  )
}

export function CareersForm() {
  return (
    <StructuredContentForm
      formType="careers"
      titleKey="forms.careers.title"
      successKey="forms.careers.success"
      extraFields={[
        { key: 'role', labelKey: 'forms.careers.role', required: true },
        { key: 'linkedin', labelKey: 'forms.careers.linkedin', type: 'url', dir: 'ltr' },
        {
          key: 'cover_note',
          labelKey: 'forms.careers.coverNote',
          type: 'textarea',
          required: true,
        },
      ]}
    />
  )
}

export function InfluencerForm() {
  return (
    <StructuredContentForm
      formType="influencer"
      titleKey="forms.influencer.title"
      successKey="forms.influencer.success"
      extraFields={[
        { key: 'platform', labelKey: 'forms.influencer.platform', required: true },
        { key: 'handle', labelKey: 'forms.influencer.handle', required: true, dir: 'ltr' },
        { key: 'followers', labelKey: 'forms.influencer.followers' },
        {
          key: 'proposal',
          labelKey: 'forms.influencer.proposal',
          type: 'textarea',
          required: true,
        },
      ]}
    />
  )
}
