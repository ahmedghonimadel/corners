import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  usePermissionsQuery,
  useRolesQuery,
  useUpdateRolePermissions,
} from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminUI'
import { useToast } from '../components/ToastContext'
import type { AdminRole } from '../types'
import { extractApiError } from '../utils/validation'

export default function RolesPage() {
  const { t } = useTranslation('admin')
  const { showToast } = useToast()

  const { data: roles, isLoading: rolesLoading } = useRolesQuery()
  const { data: permissions, isLoading: permsLoading } = usePermissionsQuery()
  const updateRole = useUpdateRolePermissions()

  const [draftMap, setDraftMap] = useState<Record<number, string[]>>({})
  const [savingRoleId, setSavingRoleId] = useState<number | null>(null)

  useEffect(() => {
    if (!roles) return
    const next: Record<number, string[]> = {}
    for (const role of roles) {
      next[role.id] = [...(role.permissions ?? [])]
    }
    setDraftMap(next)
  }, [roles])

  const isDirty = (role: AdminRole): boolean => {
    const draft = [...(draftMap[role.id] ?? [])].sort()
    const orig = [...(role.permissions ?? [])].sort()
    if (draft.length !== orig.length) return true
    return draft.some((val, idx) => val !== orig[idx])
  }

  const togglePermission = (roleId: number, permName: string) => {
    setDraftMap((prev) => {
      const current = prev[roleId] ?? []
      const next = current.includes(permName)
        ? current.filter((p) => p !== permName)
        : [...current, permName]
      return { ...prev, [roleId]: next }
    })
  }

  const handleSaveRole = async (role: AdminRole) => {
    setSavingRoleId(role.id)
    try {
      await updateRole.mutateAsync({
        id: role.id,
        permissions: draftMap[role.id] ?? [],
      })
      showToast(t('roles.permissionsUpdated'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    } finally {
      setSavingRoleId(null)
    }
  }

  const isLoading = rolesLoading || permsLoading

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('roles.title')} subtitle={t('roles.subtitle')} />

      <div className="rounded-md border border-[#400112]/40 bg-[#fef0d5] px-4 py-3 text-sm text-[#6b531b]">
        {t('roles.superAdminNote')}
      </div>

      <AdminCard>
        {isLoading ? (
          <AdminLoadingState />
        ) : !roles || !permissions || roles.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="sticky start-0 z-10 bg-neutral-50 px-4 py-3 text-start font-semibold">
                    {t('roles.permission')}
                  </th>
                  {roles.map((role) => (
                    <th key={role.id} className="min-w-[130px] px-4 py-3 text-center font-semibold">
                      <div className="flex flex-col items-center gap-1.5">
                        <StatusBadge tone={role.name === 'super-admin' ? 'accent' : 'neutral'}>
                          {role.name}
                        </StatusBadge>
                        {role.name !== 'super-admin' ? (
                          <AdminButton
                            variant="primary"
                            size="sm"
                            disabled={!isDirty(role) || savingRoleId === role.id}
                            onClick={() => handleSaveRole(role)}
                          >
                            {savingRoleId === role.id ? t('common.saving') : t('common.save')}
                          </AdminButton>
                        ) : null}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {permissions.map((perm) => (
                  <tr key={perm.id} className="hover:bg-neutral-50/70">
                    <td className="sticky start-0 bg-white px-4 py-2.5 font-mono text-xs font-medium text-neutral-800">
                      {perm.name}
                    </td>
                    {roles.map((role) => {
                      const isSuperAdmin = role.name === 'super-admin'
                      const checked = isSuperAdmin
                        ? true
                        : (draftMap[role.id] ?? []).includes(perm.name)

                      return (
                        <td key={role.id} className="px-4 py-2.5 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${role.name} - ${perm.name}`}
                            checked={checked}
                            disabled={isSuperAdmin || savingRoleId === role.id}
                            onChange={() => togglePermission(role.id, perm.name)}
                            className="h-4 w-4 rounded border-neutral-300 accent-[#400112] disabled:opacity-60"
                          />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  )
}
