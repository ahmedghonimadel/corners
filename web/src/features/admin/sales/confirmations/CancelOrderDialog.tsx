import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useLogContactAttempt,
  type ContactChannel,
  type OrderConfirmationRow,
} from '../../api/salesConfirmations'
import { AdminButton, AdminSelect, AdminTextarea, FormField } from '../../components/AdminUI'
import { useToast } from '../../components/ToastContext'
import { extractApiError, getFieldError, type ValidationErrors } from '../../utils/validation'

export interface CancelOrderDialogProps {
  open: boolean
  order: { id: number; number: string } | null
  initialChannel?: ContactChannel
  onClose: () => void
  onCancelled?: (updated: OrderConfirmationRow) => void
}

export function CancelOrderDialog({
  open,
  order,
  initialChannel = 'call',
  onClose,
  onCancelled,
}: CancelOrderDialogProps) {
  const { t } = useTranslation('admin-confirmations')
  const { showToast } = useToast()
  const logAttempt = useLogContactAttempt()

  const [channel, setChannel] = useState<ContactChannel>(initialChannel)
  const [note, setNote] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  useEffect(() => {
    if (!open) return
    setChannel(initialChannel)
    setNote('')
    setFieldErrors({})
  }, [open, initialChannel, order?.id])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !logAttempt.isPending) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, logAttempt.isPending, onClose])

  if (!open || !order) return null

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    if (!note.trim()) {
      setFieldErrors({ note: [t('cancelDialog.reasonRequiredError')] })
      return
    }

    setFieldErrors({})

    try {
      const updated = await logAttempt.mutateAsync({
        orderId: order.id,
        channel,
        outcome: 'cancelled',
        note: note.trim(),
      })
      showToast(t('toasts.cancelled', { number: order.number }), 'success')
      onCancelled?.(updated)
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, t('toasts.error'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-order-dialog-title"
    >
      <div className="w-full max-w-md rounded-md border border-neutral-200 bg-white p-6 shadow-xl">
        <h2
          id="cancel-order-dialog-title"
          className="text-lg font-semibold text-neutral-950"
          style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
        >
          {t('cancelDialog.title', { number: order.number })}
        </h2>
        <p className="mt-2 text-sm text-neutral-600">{t('cancelDialog.description')}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <FormField
            label={t('cancelDialog.channelLabel')}
            htmlFor="cancel-channel-select"
            error={getFieldError(fieldErrors, 'channel')}
          >
            <AdminSelect
              id="cancel-channel-select"
              value={channel}
              onChange={(e) => setChannel(e.target.value as ContactChannel)}
            >
              <option value="call">{t('channels.call')}</option>
              <option value="whatsapp">{t('channels.whatsapp')}</option>
            </AdminSelect>
          </FormField>

          <FormField
            label={t('cancelDialog.reasonLabel')}
            htmlFor="cancel-reason-textarea"
            required
            error={getFieldError(fieldErrors, 'note')}
          >
            <AdminTextarea
              id="cancel-reason-textarea"
              rows={3}
              maxLength={1000}
              required
              value={note}
              hasError={Boolean(getFieldError(fieldErrors, 'note'))}
              placeholder={t('cancelDialog.reasonPlaceholder')}
              onChange={(e) => setNote(e.target.value)}
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <AdminButton
              variant="outline"
              disabled={logAttempt.isPending}
              onClick={onClose}
            >
              {t('cancelDialog.keepOrder')}
            </AdminButton>
            <AdminButton type="submit" variant="danger" disabled={logAttempt.isPending}>
              {logAttempt.isPending
                ? t('cancelDialog.cancelling')
                : t('cancelDialog.confirmButton')}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  )
}
