import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import {
  useCreateLead,
  useLeadAssigneesQuery,
  type LeadSource,
} from '../../api/salesLeads'
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminPageHeader,
  AdminSelect,
  AdminTextarea,
  ForbiddenScreen,
  FormField,
} from '../../components/AdminUI'
import { useToast } from '../../components/ToastContext'
import { aedToFilsOrNull } from '../../utils/money'
import { can } from '../../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../../utils/validation'
import { LEAD_SOURCES, fromDateTimeLocalInput } from './leadUtils'

export function LeadCreateForm() {
  const { t } = useTranslation('admin-leads')
  const { localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const canCreate = can(user, 'leads.create')
  const canAssign = can(user, 'leads.assign')

  const { data: assignees } = useLeadAssigneesQuery(canCreate && canAssign)
  const createLead = useCreateLead()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [source, setSource] = useState<LeadSource>('whatsapp')
  const [interest, setInterest] = useState('')
  const [estimatedValueAed, setEstimatedValueAed] = useState('')
  const [nextFollowUp, setNextFollowUp] = useState('')
  const [assignedToId, setAssignedToId] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  if (!canCreate) {
    return <ForbiddenScreen requiredPermission="leads.create" showDashboardLink />
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFieldErrors({})

    try {
      const created = await createLead.mutateAsync({
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        source,
        interest: interest.trim() || null,
        estimated_value: aedToFilsOrNull(estimatedValueAed),
        next_follow_up_at: fromDateTimeLocalInput(nextFollowUp),
        assigned_to_id: canAssign && assignedToId ? Number(assignedToId) : null,
      })
      showToast(t('create.successToast'), 'success')
      navigate(localizePath(`/admin/leads/${created.id}`))
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('create.title')}
        subtitle={t('create.subtitle')}
        actions={
          <Link
            to={localizePath('/admin/leads')}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            {t('actions.back')}
          </Link>
        }
      />

      <AdminCard className="max-w-2xl p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t('fields.name')}
              htmlFor="create-lead-name"
              required
              error={getFieldError(fieldErrors, 'name')}
            >
              <AdminInput
                id="create-lead-name"
                type="text"
                maxLength={120}
                value={name}
                hasError={Boolean(getFieldError(fieldErrors, 'name'))}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('fields.namePlaceholder')}
              />
            </FormField>

            <FormField
              label={t('fields.source')}
              htmlFor="create-lead-source"
              required
              error={getFieldError(fieldErrors, 'source')}
            >
              <AdminSelect
                id="create-lead-source"
                value={source}
                hasError={Boolean(getFieldError(fieldErrors, 'source'))}
                onChange={(e) => setSource(e.target.value as LeadSource)}
              >
                {LEAD_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {t(`sources.${src}`)}
                  </option>
                ))}
              </AdminSelect>
            </FormField>

            <FormField
              label={t('fields.phone')}
              htmlFor="create-lead-phone"
              hint={t('create.phoneOrEmailHint')}
              error={getFieldError(fieldErrors, 'phone')}
            >
              <AdminInput
                id="create-lead-phone"
                type="tel"
                dir="ltr"
                maxLength={30}
                value={phone}
                hasError={Boolean(getFieldError(fieldErrors, 'phone'))}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t('fields.phonePlaceholder')}
              />
            </FormField>

            <FormField
              label={t('fields.email')}
              htmlFor="create-lead-email"
              error={getFieldError(fieldErrors, 'email')}
            >
              <AdminInput
                id="create-lead-email"
                type="email"
                dir="ltr"
                value={email}
                hasError={Boolean(getFieldError(fieldErrors, 'email'))}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('fields.emailPlaceholder')}
              />
            </FormField>

            <FormField
              label={t('fields.estimatedValue')}
              htmlFor="create-lead-value"
              error={getFieldError(fieldErrors, 'estimated_value')}
            >
              <AdminInput
                id="create-lead-value"
                type="number"
                min={0}
                step="0.01"
                dir="ltr"
                value={estimatedValueAed}
                hasError={Boolean(getFieldError(fieldErrors, 'estimated_value'))}
                onChange={(e) => setEstimatedValueAed(e.target.value)}
                placeholder={t('fields.estimatedValuePlaceholder')}
              />
            </FormField>

            <FormField
              label={t('fields.nextFollowUp')}
              htmlFor="create-lead-followup"
              error={getFieldError(fieldErrors, 'next_follow_up_at')}
            >
              <AdminInput
                id="create-lead-followup"
                type="datetime-local"
                dir="ltr"
                value={nextFollowUp}
                hasError={Boolean(getFieldError(fieldErrors, 'next_follow_up_at'))}
                onChange={(e) => setNextFollowUp(e.target.value)}
              />
            </FormField>
          </div>

          {canAssign ? (
            <FormField
              label={t('fields.assignee')}
              htmlFor="create-lead-assignee"
              error={getFieldError(fieldErrors, 'assigned_to_id')}
            >
              <AdminSelect
                id="create-lead-assignee"
                value={assignedToId}
                hasError={Boolean(getFieldError(fieldErrors, 'assigned_to_id'))}
                onChange={(e) => setAssignedToId(e.target.value)}
              >
                <option value="">{t('common.unassigned')}</option>
                {assignees?.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.name}
                  </option>
                ))}
              </AdminSelect>
            </FormField>
          ) : null}

          <FormField
            label={t('fields.interest')}
            htmlFor="create-lead-interest"
            error={getFieldError(fieldErrors, 'interest')}
          >
            <AdminTextarea
              id="create-lead-interest"
              rows={3}
              maxLength={1000}
              value={interest}
              hasError={Boolean(getFieldError(fieldErrors, 'interest'))}
              onChange={(e) => setInterest(e.target.value)}
              placeholder={t('fields.interestPlaceholder')}
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              to={localizePath('/admin/leads')}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {t('lostDialog.cancel')}
            </Link>
            <AdminButton type="submit" disabled={createLead.isPending}>
              {createLead.isPending ? t('create.submitting') : t('create.submit')}
            </AdminButton>
          </div>
        </form>
      </AdminCard>
    </div>
  )
}
