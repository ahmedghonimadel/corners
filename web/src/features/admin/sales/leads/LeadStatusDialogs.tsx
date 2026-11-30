import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useUpdateLead, type Lead } from '../../api/salesLeads'
import { AdminButton, AdminInput, AdminTextarea, FormField } from '../../components/AdminUI'
import { useToast } from '../../components/ToastContext'
import { extractApiError, getFieldError, type ValidationErrors } from '../../utils/validation'

export interface LeadStatusDialogProps {
  lead: Pick<Lead, 'id' | 'name'> | null
  onClose: () => void
  onUpdated?: () => void
}

function LostReasonDialogInner({
  lead,
  onClose,
  onUpdated,
}: {
  lead: Pick<Lead, 'id' | 'name'>
  onClose: () => void
  onUpdated?: () => void
}) {
  const { t } = useTranslation('admin-leads')
  const { showToast } = useToast()
  const titleId = useId()
  const inputId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)

  const [reason, setReason] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})
  const updateLead = useUpdateLead()

  useEffect(() => {
    dialogRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !updateLead.isPending) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [updateLead.isPending, onClose])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = reason.trim()
    if (!trimmed) {
      setFieldErrors({ lost_reason: [t('lostDialog.reasonRequired')] })
      return
    }

    setFieldErrors({})
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        payload: { status: 'lost', lost_reason: trimmed },
      })
      showToast(t('detail.statusUpdatedToast'), 'success')
      onUpdated?.()
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-md border border-neutral-200 bg-white p-6 shadow-xl outline-none"
      >
        <h2
          id={titleId}
          className="text-lg font-semibold text-neutral-950"
          style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
        >
          {t('lostDialog.title')}
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          {t('lostDialog.subtitle', { name: lead.name })}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <FormField
            label={t('lostDialog.reasonLabel')}
            htmlFor={inputId}
            required
            error={getFieldError(fieldErrors, 'lost_reason')}
          >
            <AdminTextarea
              id={inputId}
              rows={3}
              maxLength={500}
              value={reason}
              hasError={Boolean(getFieldError(fieldErrors, 'lost_reason'))}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('lostDialog.reasonPlaceholder')}
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <AdminButton variant="outline" disabled={updateLead.isPending} onClick={onClose}>
              {t('lostDialog.cancel')}
            </AdminButton>
            <AdminButton type="submit" variant="danger" disabled={updateLead.isPending}>
              {updateLead.isPending ? t('lostDialog.submitting') : t('lostDialog.submit')}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  )
}

export function LostReasonDialog({ lead, onClose, onUpdated }: LeadStatusDialogProps) {
  if (!lead) return null
  return <LostReasonDialogInner key={lead.id} lead={lead} onClose={onClose} onUpdated={onUpdated} />
}

function WonOrderDialogInner({
  lead,
  onClose,
  onUpdated,
}: {
  lead: Pick<Lead, 'id' | 'name'>
  onClose: () => void
  onUpdated?: () => void
}) {
  const { t } = useTranslation('admin-leads')
  const { showToast } = useToast()
  const titleId = useId()
  const inputId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)

  const [orderNumber, setOrderNumber] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})
  const updateLead = useUpdateLead()

  useEffect(() => {
    dialogRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !updateLead.isPending) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [updateLead.isPending, onClose])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFieldErrors({})

    const trimmed = orderNumber.trim()
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        payload: {
          status: 'won',
          order_number: trimmed === '' ? null : trimmed,
        },
      })
      showToast(t('detail.statusUpdatedToast'), 'success')
      onUpdated?.()
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-md border border-neutral-200 bg-white p-6 shadow-xl outline-none"
      >
        <h2
          id={titleId}
          className="text-lg font-semibold text-neutral-950"
          style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
        >
          {t('wonDialog.title')}
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          {t('wonDialog.subtitle', { name: lead.name })}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <FormField
            label={t('wonDialog.orderNumberLabel')}
            htmlFor={inputId}
            hint={t('wonDialog.orderNumberHint')}
            error={getFieldError(fieldErrors, 'order_number')}
          >
            <AdminInput
              id={inputId}
              type="text"
              dir="ltr"
              value={orderNumber}
              hasError={Boolean(getFieldError(fieldErrors, 'order_number'))}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder={t('wonDialog.orderNumberPlaceholder')}
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <AdminButton variant="outline" disabled={updateLead.isPending} onClick={onClose}>
              {t('wonDialog.cancel')}
            </AdminButton>
            <AdminButton type="submit" disabled={updateLead.isPending}>
              {updateLead.isPending ? t('wonDialog.submitting') : t('wonDialog.submit')}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  )
}

export function WonOrderDialog({ lead, onClose, onUpdated }: LeadStatusDialogProps) {
  if (!lead) return null
  return <WonOrderDialogInner key={lead.id} lead={lead} onClose={onClose} onUpdated={onUpdated} />
}
