import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FollowUpOutcome } from '../../api/salesCarts'
import { useCreateCartFollowUp } from '../../api/salesCarts'
import {
  AdminButton,
  AdminSelect,
  AdminTextarea,
  FormField,
} from '../../components/AdminUI'
import { useToast } from '../../components/ToastContext'
import { extractApiError, getFieldError, type ValidationErrors } from '../../utils/validation'
import { FOLLOW_UP_OUTCOMES } from './cartUtils'

export interface FollowUpDialogProps {
  cartId: number | null
  onClose: () => void
}

export function FollowUpDialog({ cartId, onClose }: FollowUpDialogProps) {
  const { t } = useTranslation('admin-carts')
  const { showToast } = useToast()
  const titleId = useId()
  const selectId = useId()
  const noteId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)

  const [outcome, setOutcome] = useState<FollowUpOutcome>('contacted')
  const [note, setNote] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const createFollowUp = useCreateCartFollowUp(cartId ?? '')
  const open = cartId !== null

  useEffect(() => {
    if (!open) return
    setOutcome('contacted')
    setNote('')
    setFieldErrors({})
    dialogRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !createFollowUp.isPending) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, cartId, createFollowUp.isPending, onClose])

  if (!open) return null

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (cartId === null) return

    setFieldErrors({})
    const trimmedNote = note.trim()

    try {
      await createFollowUp.mutateAsync({
        outcome,
        note: trimmedNote === '' ? null : trimmedNote,
      })
      showToast(t('dialog.successToast'), 'success')
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, t('dialog.errorGeneric'))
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
          {t('dialog.title')}
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          {t('dialog.subtitle', { id: cartId })}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <FormField
            label={t('dialog.outcomeLabel')}
            htmlFor={selectId}
            required
            error={getFieldError(fieldErrors, 'outcome')}
          >
            <AdminSelect
              id={selectId}
              value={outcome}
              hasError={Boolean(getFieldError(fieldErrors, 'outcome'))}
              onChange={(e) => setOutcome(e.target.value as FollowUpOutcome)}
            >
              {FOLLOW_UP_OUTCOMES.map((item) => (
                <option key={item} value={item}>
                  {t(`outcomes.${item}`)}
                </option>
              ))}
            </AdminSelect>
          </FormField>

          <FormField
            label={t('dialog.noteLabel')}
            htmlFor={noteId}
            error={getFieldError(fieldErrors, 'note')}
          >
            <AdminTextarea
              id={noteId}
              rows={3}
              maxLength={1000}
              value={note}
              hasError={Boolean(getFieldError(fieldErrors, 'note'))}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('dialog.notePlaceholder')}
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <AdminButton
              variant="outline"
              disabled={createFollowUp.isPending}
              onClick={onClose}
            >
              {t('dialog.cancel')}
            </AdminButton>
            <AdminButton type="submit" disabled={createFollowUp.isPending}>
              {createFollowUp.isPending ? t('dialog.submitting') : t('dialog.submit')}
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  )
}
