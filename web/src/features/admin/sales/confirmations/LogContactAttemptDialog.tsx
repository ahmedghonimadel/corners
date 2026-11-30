import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useLogContactAttempt,
  type ContactChannel,
  type ContactOutcome,
  type OrderConfirmationRow,
} from '../../api/salesConfirmations'
import {
  AdminButton,
  AdminInput,
  AdminSelect,
  AdminTextarea,
  FormField,
} from '../../components/AdminUI'
import { useToast } from '../../components/ToastContext'
import { extractApiError, getFieldError, type ValidationErrors } from '../../utils/validation'

const OUTCOMES: ContactOutcome[] = [
  'confirmed',
  'no_answer',
  'callback_requested',
  'wrong_number',
  'cancelled',
]

export interface LogContactAttemptDialogProps {
  open: boolean
  order: { id: number; number: string } | null
  initialChannel?: ContactChannel
  onClose: () => void
  onLogged?: (updated: OrderConfirmationRow) => void
}

export function LogContactAttemptDialog({
  open,
  order,
  initialChannel = 'call',
  onClose,
  onLogged,
}: LogContactAttemptDialogProps) {
  const { t } = useTranslation('admin-confirmations')
  const { showToast } = useToast()
  const logAttempt = useLogContactAttempt()

  const [channel, setChannel] = useState<ContactChannel>(initialChannel)
  const [outcome, setOutcome] = useState<ContactOutcome>('no_answer')
  const [note, setNote] = useState('')
  const [callbackAt, setCallbackAt] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  useEffect(() => {
    if (!open) return
    setChannel(initialChannel)
    setOutcome('no_answer')
    setNote('')
    setCallbackAt('')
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

  const needsCallback = outcome === 'callback_requested'
  const needsNote = outcome === 'cancelled'

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    const clientErrors: ValidationErrors = {}

    if (needsCallback) {
      if (!callbackAt.trim()) {
        clientErrors.callback_at = [t('logDialog.callbackRequiredError')]
      } else {
        const parsedMs = new Date(callbackAt).getTime()
        if (!Number.isFinite(parsedMs) || parsedMs <= Date.now()) {
          clientErrors.callback_at = [t('logDialog.callbackFutureError')]
        }
      }
    }

    if (needsNote && !note.trim()) {
      clientErrors.note = [t('logDialog.noteRequiredError')]
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setFieldErrors({})

    try {
      const updated = await logAttempt.mutateAsync({
        orderId: order.id,
        channel,
        outcome,
        note: note.trim() || undefined,
        callback_at: needsCallback ? new Date(callbackAt).toISOString() : undefined,
      })

      const toastKey =
        outcome === 'confirmed'
          ? 'toasts.confirmed'
          : outcome === 'cancelled'
            ? 'toasts.cancelled'
            : 'toasts.logged'
      showToast(t(toastKey, { number: order.number }), 'success')
      onLogged?.(updated)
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
      aria-labelledby="log-contact-dialog-title"
    >
      <div className="w-full max-w-lg rounded-md border border-neutral-200 bg-white p-6 shadow-xl">
        <h2
          id="log-contact-dialog-title"
          className="text-lg font-semibold text-neutral-950"
          style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
        >
          {t('logDialog.title', { number: order.number })}
        </h2>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <FormField
            label={t('logDialog.channelLabel')}
            htmlFor="contact-channel-select"
            error={getFieldError(fieldErrors, 'channel')}
          >
            <AdminSelect
              id="contact-channel-select"
              value={channel}
              hasError={Boolean(getFieldError(fieldErrors, 'channel'))}
              onChange={(e) => setChannel(e.target.value as ContactChannel)}
            >
              <option value="call">{t('channels.call')}</option>
              <option value="whatsapp">{t('channels.whatsapp')}</option>
            </AdminSelect>
          </FormField>

          <FormField
            label={t('logDialog.outcomeLabel')}
            htmlFor="contact-outcome-select"
            error={getFieldError(fieldErrors, 'outcome')}
          >
            <AdminSelect
              id="contact-outcome-select"
              value={outcome}
              hasError={Boolean(getFieldError(fieldErrors, 'outcome'))}
              onChange={(e) => {
                setOutcome(e.target.value as ContactOutcome)
                setFieldErrors({})
              }}
            >
              {OUTCOMES.map((value) => (
                <option key={value} value={value}>
                  {t(`outcomes.${value}`)}
                </option>
              ))}
            </AdminSelect>
          </FormField>

          {needsCallback ? (
            <FormField
              label={t('logDialog.callbackAtLabel')}
              htmlFor="contact-callback-input"
              hint={t('logDialog.callbackAtHint')}
              required
              error={getFieldError(fieldErrors, 'callback_at')}
            >
              <AdminInput
                id="contact-callback-input"
                type="datetime-local"
                required
                value={callbackAt}
                hasError={Boolean(getFieldError(fieldErrors, 'callback_at'))}
                onChange={(e) => setCallbackAt(e.target.value)}
              />
            </FormField>
          ) : null}

          <FormField
            label={t('logDialog.noteLabel')}
            htmlFor="contact-note-textarea"
            required={needsNote}
            error={getFieldError(fieldErrors, 'note')}
          >
            <AdminTextarea
              id="contact-note-textarea"
              rows={3}
              maxLength={1000}
              required={needsNote}
              value={note}
              hasError={Boolean(getFieldError(fieldErrors, 'note'))}
              placeholder={
                needsNote ? t('logDialog.noteRequiredPlaceholder') : t('logDialog.notePlaceholder')
              }
              onChange={(e) => setNote(e.target.value)}
            />
          </FormField>

          {getFieldError(fieldErrors, 'order') ? (
            <p role="alert" className="text-xs font-medium text-red-600">
              {getFieldError(fieldErrors, 'order')}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-2">
            <AdminButton
              variant="outline"
              disabled={logAttempt.isPending}
              onClick={onClose}
            >
              {t('logDialog.cancel')}
            </AdminButton>
            <AdminButton type="submit" variant="secondary" disabled={logAttempt.isPending}>
              {logAttempt.isPending ? t('logDialog.submitting') : t('logDialog.submit')}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  )
}
