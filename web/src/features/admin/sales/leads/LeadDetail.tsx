import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import {
  useAddLeadActivity,
  useDeleteLead,
  useLeadAssigneesQuery,
  useLeadQuery,
  useUpdateLead,
  type ClientLeadActivityType,
  type LeadActivity,
  type LeadDetail as LeadDetailType,
  type LeadSource,
  type LeadStatus,
} from '../../api/salesLeads'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
  AdminTextarea,
  FormField,
  StatusBadge,
} from '../../components/AdminUI'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useToast } from '../../components/ToastContext'
import { aedToFilsOrNull, filsToAed } from '../../utils/money'
import { can } from '../../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../../utils/validation'
import { LeadContactButtons } from './LeadContactButtons'
import { LostReasonDialog, WonOrderDialog } from './LeadStatusDialogs'
import {
  CLIENT_ACTIVITY_TYPES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  formatAbsoluteTimestamp,
  formatRelativeTime,
  fromDateTimeLocalInput,
  leadStatusTone,
  toDateTimeLocalInput,
} from './leadUtils'

function LeadEditForm({
  lead,
  canUpdate,
}: {
  lead: LeadDetailType
  canUpdate: boolean
}) {
  const { t } = useTranslation('admin-leads')
  const { showToast } = useToast()
  const updateLead = useUpdateLead()

  const [name, setName] = useState(lead.name)
  const [phone, setPhone] = useState(lead.phone ?? '')
  const [email, setEmail] = useState(lead.email ?? '')
  const [source, setSource] = useState<LeadSource>(lead.source)
  const [interest, setInterest] = useState(lead.interest ?? '')
  const [estimatedValueAed, setEstimatedValueAed] = useState(
    filsToAed(lead.estimated_value?.amount),
  )
  const [nextFollowUp, setNextFollowUp] = useState(
    toDateTimeLocalInput(lead.next_follow_up_at),
  )
  const [editErrors, setEditErrors] = useState<ValidationErrors>({})

  const handleDetailsSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUpdate) return

    setEditErrors({})
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        payload: {
          name: name.trim(),
          phone: phone.trim() || null,
          email: email.trim() || null,
          source,
          interest: interest.trim() || null,
          estimated_value: aedToFilsOrNull(estimatedValueAed),
          next_follow_up_at: fromDateTimeLocalInput(nextFollowUp),
        },
      })
      showToast(t('detail.updatedToast'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setEditErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <AdminCard className="p-6">
      <h2
        className="mb-4 text-lg font-semibold text-neutral-950"
        style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
      >
        {t('detail.infoTitle')}
      </h2>

      <form onSubmit={handleDetailsSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t('fields.name')}
            htmlFor="lead-detail-name"
            required
            error={getFieldError(editErrors, 'name')}
          >
            <AdminInput
              id="lead-detail-name"
              type="text"
              value={name}
              disabled={!canUpdate}
              hasError={Boolean(getFieldError(editErrors, 'name'))}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField
            label={t('fields.source')}
            htmlFor="lead-detail-source"
            required
            error={getFieldError(editErrors, 'source')}
          >
            <AdminSelect
              id="lead-detail-source"
              value={source}
              disabled={!canUpdate}
              hasError={Boolean(getFieldError(editErrors, 'source'))}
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
            htmlFor="lead-detail-phone"
            error={getFieldError(editErrors, 'phone')}
          >
            <AdminInput
              id="lead-detail-phone"
              type="tel"
              dir="ltr"
              value={phone}
              disabled={!canUpdate}
              hasError={Boolean(getFieldError(editErrors, 'phone'))}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FormField>

          <FormField
            label={t('fields.email')}
            htmlFor="lead-detail-email"
            error={getFieldError(editErrors, 'email')}
          >
            <AdminInput
              id="lead-detail-email"
              type="email"
              dir="ltr"
              value={email}
              disabled={!canUpdate}
              hasError={Boolean(getFieldError(editErrors, 'email'))}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField
            label={t('fields.estimatedValue')}
            htmlFor="lead-detail-value"
            error={getFieldError(editErrors, 'estimated_value')}
          >
            <AdminInput
              id="lead-detail-value"
              type="number"
              min={0}
              step="0.01"
              dir="ltr"
              value={estimatedValueAed}
              disabled={!canUpdate}
              hasError={Boolean(getFieldError(editErrors, 'estimated_value'))}
              onChange={(e) => setEstimatedValueAed(e.target.value)}
              placeholder={t('fields.estimatedValuePlaceholder')}
            />
          </FormField>

          <FormField
            label={t('fields.nextFollowUp')}
            htmlFor="lead-detail-followup"
            error={getFieldError(editErrors, 'next_follow_up_at')}
          >
            <AdminInput
              id="lead-detail-followup"
              type="datetime-local"
              dir="ltr"
              value={nextFollowUp}
              disabled={!canUpdate}
              hasError={Boolean(getFieldError(editErrors, 'next_follow_up_at'))}
              onChange={(e) => setNextFollowUp(e.target.value)}
            />
          </FormField>
        </div>

        <FormField
          label={t('fields.interest')}
          htmlFor="lead-detail-interest"
          error={getFieldError(editErrors, 'interest')}
        >
          <AdminTextarea
            id="lead-detail-interest"
            rows={3}
            maxLength={1000}
            value={interest}
            disabled={!canUpdate}
            hasError={Boolean(getFieldError(editErrors, 'interest'))}
            onChange={(e) => setInterest(e.target.value)}
          />
        </FormField>

        {canUpdate ? (
          <div className="flex justify-end pt-2">
            <AdminButton type="submit" disabled={updateLead.isPending}>
              {updateLead.isPending ? t('actions.saving') : t('actions.save')}
            </AdminButton>
          </div>
        ) : null}
      </form>
    </AdminCard>
  )
}

export function LeadDetail() {
  const { id } = useParams<{ id: string }>()
  const { t } = useTranslation('admin-leads')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const canUpdate = can(user, 'leads.update')
  const canAssign = can(user, 'leads.assign')
  const canDelete = can(user, 'leads.delete')

  const { data: lead, isLoading } = useLeadQuery(id)
  const { data: assignees } = useLeadAssigneesQuery(canAssign)
  const updateLead = useUpdateLead()
  const addActivity = useAddLeadActivity(id ?? '')
  const deleteLead = useDeleteLead()

  const [activityType, setActivityType] = useState<ClientLeadActivityType>('note')
  const [activityBody, setActivityBody] = useState('')
  const [activityFollowUp, setActivityFollowUp] = useState('')
  const [activityErrors, setActivityErrors] = useState<ValidationErrors>({})

  const [lostOpen, setLostOpen] = useState(false)
  const [wonOpen, setWonOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (isLoading) {
    return <AdminLoadingState />
  }

  if (!lead) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title={t('title')}
          actions={
            <Link
              to={localizePath('/admin/leads')}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {t('actions.back')}
            </Link>
          }
        />
        <AdminCard className="p-6">
          <AdminEmptyState message={t('detail.notFound')} />
        </AdminCard>
      </div>
    )
  }

  const handleStatusChange = async (nextStatus: LeadStatus) => {
    if (!canUpdate || nextStatus === lead.status) return
    if (nextStatus === 'lost') {
      setLostOpen(true)
      return
    }
    if (nextStatus === 'won') {
      setWonOpen(true)
      return
    }
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        payload: { status: nextStatus },
      })
      showToast(t('detail.statusUpdatedToast'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const handleAssigneeChange = async (assignedToId: number | null) => {
    if (!canUpdate) return
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        payload: { assigned_to_id: assignedToId },
      })
      showToast(t('detail.assigneeUpdatedToast'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const handleAddActivity = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUpdate) return

    const trimmedBody = activityBody.trim()
    if (!trimmedBody) {
      setActivityErrors({ body: [t('detail.activityBodyRequired')] })
      return
    }

    setActivityErrors({})
    try {
      await addActivity.mutateAsync({
        type: activityType,
        body: trimmedBody,
        next_follow_up_at: fromDateTimeLocalInput(activityFollowUp),
      })
      setActivityBody('')
      setActivityFollowUp('')
      showToast(t('detail.activityAddedToast'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setActivityErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  const handleDelete = async () => {
    if (!canDelete) return
    try {
      await deleteLead.mutateAsync(lead.id)
      showToast(t('detail.deletedToast'), 'success')
      navigate(localizePath('/admin/leads'))
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    } finally {
      setDeleteOpen(false)
    }
  }

  const renderActivityDescription = (activity: LeadActivity) => {
    if (activity.type === 'status_change') {
      const fromLabel = activity.meta?.from
        ? t(`statuses.${activity.meta.from}`, { defaultValue: activity.meta.from })
        : t('common.notSet')
      const toLabel = activity.meta?.to
        ? t(`statuses.${activity.meta.to}`, { defaultValue: activity.meta.to })
        : t('common.notSet')
      return (
        <p className="text-xs font-medium text-neutral-800">
          {t('detail.systemStatusChange', { from: fromLabel, to: toLabel })}
        </p>
      )
    }

    if (activity.type === 'assignment') {
      const fromName = activity.meta?.from_name || t('common.unassigned')
      const toName = activity.meta?.to_name || t('common.unassigned')
      return (
        <p className="text-xs font-medium text-neutral-800">
          {t('detail.systemAssignment', { from: fromName, to: toName })}
        </p>
      )
    }

    return activity.body ? (
      <p className="mt-1.5 whitespace-pre-wrap text-sm text-neutral-700">{activity.body}</p>
    ) : null
  }

  const isAssignedToMe = Boolean(user && lead.assignee?.id === user.id)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={lead.name}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={leadStatusTone(lead.status)}>
              {t(`statuses.${lead.status}`)}
            </StatusBadge>
            {lead.is_overdue ? (
              <StatusBadge tone="danger">{t('detail.overdueBadge')}</StatusBadge>
            ) : null}
            <LeadContactButtons name={lead.name} phone={lead.phone} />
            {canDelete ? (
              <AdminButton variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                {t('actions.delete')}
              </AdminButton>
            ) : null}
            <Link
              to={localizePath('/admin/leads')}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {t('actions.back')}
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <LeadEditForm
            key={`${lead.id}-${lead.updated_at}`}
            lead={lead}
            canUpdate={canUpdate}
          />

          <AdminCard className="p-6">
            <h2
              className="text-lg font-semibold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {t('detail.timelineTitle')}
            </h2>

            {canUpdate ? (
              <form
                onSubmit={handleAddActivity}
                noValidate
                className="mt-4 space-y-3 rounded-md border border-neutral-200 bg-[#f9f8f5] p-4"
              >
                <h3 className="text-sm font-semibold text-neutral-900">
                  {t('detail.addActivityTitle')}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    label={t('detail.activityTypeLabel')}
                    htmlFor="lead-activity-type"
                    error={getFieldError(activityErrors, 'type')}
                  >
                    <AdminSelect
                      id="lead-activity-type"
                      value={activityType}
                      hasError={Boolean(getFieldError(activityErrors, 'type'))}
                      onChange={(e) => setActivityType(e.target.value as ClientLeadActivityType)}
                    >
                      {CLIENT_ACTIVITY_TYPES.map((typeOption) => (
                        <option key={typeOption} value={typeOption}>
                          {t(`activityTypes.${typeOption}`)}
                        </option>
                      ))}
                    </AdminSelect>
                  </FormField>

                  <FormField
                    label={t('detail.activityFollowUpLabel')}
                    htmlFor="lead-activity-followup"
                    error={getFieldError(activityErrors, 'next_follow_up_at')}
                  >
                    <AdminInput
                      id="lead-activity-followup"
                      type="datetime-local"
                      dir="ltr"
                      value={activityFollowUp}
                      hasError={Boolean(getFieldError(activityErrors, 'next_follow_up_at'))}
                      onChange={(e) => setActivityFollowUp(e.target.value)}
                    />
                  </FormField>
                </div>

                <FormField
                  label={t('detail.activityBodyLabel')}
                  htmlFor="lead-activity-body"
                  required
                  error={getFieldError(activityErrors, 'body')}
                >
                  <AdminTextarea
                    id="lead-activity-body"
                    rows={3}
                    maxLength={2000}
                    value={activityBody}
                    hasError={Boolean(getFieldError(activityErrors, 'body'))}
                    onChange={(e) => setActivityBody(e.target.value)}
                    placeholder={t('detail.activityBodyPlaceholder')}
                  />
                </FormField>

                <div className="flex justify-end">
                  <AdminButton type="submit" size="sm" disabled={addActivity.isPending}>
                    {addActivity.isPending
                      ? t('detail.addingActivity')
                      : t('detail.addActivitySubmit')}
                  </AdminButton>
                </div>
              </form>
            ) : null}

            {lead.activities.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">{t('detail.noActivities')}</p>
            ) : (
              <ol className="mt-5 space-y-4 border-s-2 border-neutral-200 ps-4">
                {lead.activities.map((activity) => {
                  const isSystem =
                    activity.type === 'status_change' || activity.type === 'assignment'
                  return (
                    <li
                      key={activity.id}
                      data-system={isSystem ? 'true' : 'false'}
                      className={
                        isSystem
                          ? 'relative rounded-md border border-neutral-200/80 bg-neutral-50 px-3.5 py-2.5'
                          : 'relative'
                      }
                    >
                      <span
                        className={[
                          'absolute -start-[21px] top-2 h-2.5 w-2.5 rounded-full border-2 border-white',
                          isSystem ? 'bg-neutral-400' : 'bg-[#cebb8d]',
                        ].join(' ')}
                        aria-hidden="true"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={isSystem ? 'neutral' : 'accent'}>
                            {t(`activityTypes.${activity.type}`, {
                              defaultValue: activity.type,
                            })}
                          </StatusBadge>
                          {activity.staff_name ? (
                            <span className="text-xs text-neutral-500">
                              {t('detail.systemStaff', { name: activity.staff_name })}
                            </span>
                          ) : null}
                        </div>
                        <time
                          dateTime={activity.created_at}
                          title={formatAbsoluteTimestamp(activity.created_at, locale)}
                          className="text-xs text-neutral-500"
                        >
                          {formatRelativeTime(activity.created_at, locale)}
                        </time>
                      </div>

                      <div className="mt-1.5">{renderActivityDescription(activity)}</div>
                    </li>
                  )
                })}
              </ol>
            )}
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard className="space-y-4 p-6 text-sm">
            <FormField label={t('detail.statusLabel')} htmlFor="lead-header-status">
              <AdminSelect
                id="lead-header-status"
                value={lead.status}
                disabled={!canUpdate || updateLead.isPending}
                onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </AdminSelect>
            </FormField>

            {lead.status === 'lost' && lead.lost_reason ? (
              <div className="rounded border border-red-200 bg-red-50/70 p-3 text-xs">
                <p className="font-semibold text-[#c81e1e]">{t('detail.lostReasonLabel')}</p>
                <p className="mt-1 text-neutral-800">{lead.lost_reason}</p>
              </div>
            ) : null}

            <div className="space-y-2 border-t border-neutral-100 pt-4">
              <label
                htmlFor={canAssign ? 'lead-header-assignee' : undefined}
                className="block text-sm font-medium text-neutral-800"
              >
                {t('detail.assigneeLabel')}
              </label>

              {canAssign ? (
                <AdminSelect
                  id="lead-header-assignee"
                  value={lead.assignee ? String(lead.assignee.id) : ''}
                  disabled={!canUpdate || updateLead.isPending}
                  onChange={(e) =>
                    handleAssigneeChange(e.target.value ? Number(e.target.value) : null)
                  }
                >
                  <option value="">{t('common.unassigned')}</option>
                  {assignees?.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.name}
                    </option>
                  ))}
                </AdminSelect>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-neutral-900">
                    {lead.assignee?.name ?? t('common.unassigned')}
                  </span>
                  {canUpdate && !lead.assignee && user ? (
                    <AdminButton
                      variant="outline"
                      size="sm"
                      disabled={updateLead.isPending}
                      onClick={() => handleAssigneeChange(user.id)}
                    >
                      {t('actions.assignToMe')}
                    </AdminButton>
                  ) : null}
                  {canUpdate && isAssignedToMe ? (
                    <AdminButton
                      variant="ghost"
                      size="sm"
                      disabled={updateLead.isPending}
                      onClick={() => handleAssigneeChange(null)}
                    >
                      {t('actions.unassign')}
                    </AdminButton>
                  ) : null}
                </div>
              )}
            </div>
          </AdminCard>

          <AdminCard className="space-y-3 p-6 text-sm">
            <h3 className="font-semibold text-neutral-900">{t('detail.linkedTitle')}</h3>

            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-neutral-500">{t('detail.orderLabel')}</dt>
                <dd>
                  {lead.order ? (
                    <Link
                      to={localizePath(`/admin/orders/${lead.order.id}`)}
                      className="font-semibold text-[#8a6d2b] hover:underline"
                    >
                      {lead.order.number}
                    </Link>
                  ) : (
                    <span className="text-neutral-400">{t('common.notSet')}</span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-neutral-500">{t('detail.formSubmissionLabel')}</dt>
                <dd>
                  {lead.form_submission_id ? (
                    <Link
                      to={localizePath('/admin/forms')}
                      className="font-semibold text-[#8a6d2b] hover:underline"
                    >
                      {t('detail.formSubmissionRef', { id: lead.form_submission_id })}
                    </Link>
                  ) : (
                    <span className="text-neutral-400">{t('common.notSet')}</span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
                <dt className="text-neutral-500">{t('detail.createdAt')}</dt>
                <dd>
                  <time
                    dateTime={lead.created_at}
                    title={formatAbsoluteTimestamp(lead.created_at, locale)}
                    className="text-neutral-700"
                  >
                    {formatRelativeTime(lead.created_at, locale)}
                  </time>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-neutral-500">{t('detail.updatedAt')}</dt>
                <dd>
                  <time
                    dateTime={lead.updated_at}
                    title={formatAbsoluteTimestamp(lead.updated_at, locale)}
                    className="text-neutral-700"
                  >
                    {formatRelativeTime(lead.updated_at, locale)}
                  </time>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-neutral-500">{t('detail.lastActivity')}</dt>
                <dd>
                  {lead.last_activity_at ? (
                    <time
                      dateTime={lead.last_activity_at}
                      title={formatAbsoluteTimestamp(lead.last_activity_at, locale)}
                      className="text-neutral-700"
                    >
                      {formatRelativeTime(lead.last_activity_at, locale)}
                    </time>
                  ) : (
                    <span className="text-neutral-400">{t('common.notSet')}</span>
                  )}
                </dd>
              </div>
            </dl>
          </AdminCard>
        </div>
      </div>

      <LostReasonDialog lead={lostOpen ? lead : null} onClose={() => setLostOpen(false)} />
      <WonOrderDialog lead={wonOpen ? lead : null} onClose={() => setWonOpen(false)} />

      <ConfirmDialog
        open={deleteOpen}
        title={t('detail.deleteConfirmTitle')}
        message={t('detail.deleteConfirmMessage', { name: lead.name })}
        isPending={deleteLead.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}
