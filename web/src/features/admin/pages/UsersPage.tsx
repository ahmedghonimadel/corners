import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '@/features/account/hooks'
import {
  useRolesQuery,
  useUpdateUserRoles,
  useUsersQuery,
} from '../api/useAdminQueries'
import { useUrlListState } from '../hooks/useUrlListState'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminPagination,
  AdminSelect,
  StatusBadge,
} from '../components/AdminUI'
import { useToast } from '../components/ToastContext'
import type { AdminUser } from '../types'
import { can } from '../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

const FALLBACK_ROLES = [
  'super-admin',
  'admin',
  'catalog-manager',
  'order-manager',
  'content-editor',
  'support',
  'customer',
]

export default function UsersPage() {
  const { t } = useTranslation('admin')
  const { data: currentUser } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['role'] })
  const roleFilter = filters.role
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null)
  const [draftRoles, setDraftRoles] = useState<string[]>([])
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const canManageRoles = can(currentUser, 'roles.manage')
  const canUpdateUsers = can(currentUser, 'users.update')
  const isCurrentSuperAdmin = currentUser?.roles?.includes('super-admin') ?? false

  const { data, isLoading } = useUsersQuery({
    search: search.trim(),
    role: roleFilter,
    page,
    per_page: 20,
  })
  const { data: rolesData } = useRolesQuery(canManageRoles)
  const updateUserRoles = useUpdateUserRoles()

  const availableRoles =
    rolesData && rolesData.length > 0
      ? rolesData.map((r) => r.name)
      : FALLBACK_ROLES

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user)
    setDraftRoles([...(user.roles ?? [])])
    setFieldErrors({})
  }

  const toggleRole = (roleName: string) => {
    setDraftRoles((prev) =>
      prev.includes(roleName)
        ? prev.filter((item) => item !== roleName)
        : [...prev, roleName],
    )
  }

  const handleSaveRoles = async (e: FormEvent) => {
    e.preventDefault()
    if (!editingUser || !canUpdateUsers) return
    setFieldErrors({})

    try {
      await updateUserRoles.mutateAsync({
        id: editingUser.id,
        roles: draftRoles,
      })
      showToast(t('users.rolesUpdated'), 'success')
      setEditingUser(null)
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('users.title')} subtitle={t('users.subtitle')} />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="users-search" className="sr-only">
              {t('users.searchPlaceholder')}
            </label>
            <AdminInput
              id="users-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
              }}
              placeholder={t('users.searchPlaceholder')}
            />
          </div>
          <div className="w-full sm:w-52">
            <label htmlFor="users-role-filter" className="sr-only">
              {t('users.roles')}
            </label>
            <AdminSelect
              id="users-role-filter"
              value={roleFilter}
              onChange={(e) => {
                setFilter('role', e.target.value)
              }}
            >
              <option value="">{t('common.all')}</option>
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </AdminSelect>
          </div>
        </div>

        {isLoading ? (
          <AdminLoadingState />
        ) : !data || data.data.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('users.user')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('users.phone')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('users.roles')}</th>
                    {canUpdateUsers ? (
                      <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((u) => (
                    <tr key={u.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-neutral-950">{u.name}</p>
                        <p className="text-xs text-neutral-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-neutral-700" dir="ltr">
                        {u.phone ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(u.roles ?? []).map((role) => (
                            <StatusBadge
                              key={role}
                              tone={role === 'super-admin' ? 'accent' : 'neutral'}
                            >
                              {role}
                            </StatusBadge>
                          ))}
                        </div>
                      </td>
                      {canUpdateUsers ? (
                        <td className="px-4 py-3 text-end">
                          <AdminButton
                            variant="outline"
                            size="sm"
                            disabled={
                              !isCurrentSuperAdmin && u.roles?.includes('super-admin')
                            }
                            onClick={() => openEditModal(u)}
                          >
                            {t('users.editRoles')}
                          </AdminButton>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination
              currentPage={data.meta.current_page}
              lastPage={data.meta.last_page}
              total={data.meta.total}
              onPageChange={setPage}
            />
          </>
        )}
      </AdminCard>

      {editingUser ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-roles-title"
        >
          <div className="w-full max-w-md rounded-md border border-neutral-200 bg-white shadow-xl">
            <div className="border-b border-neutral-200 px-6 py-4">
              <h2
                id="edit-user-roles-title"
                className="text-lg font-semibold text-neutral-950"
                style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
              >
                {t('users.editRoles')} — {editingUser.name}
              </h2>
              <p className="text-xs text-neutral-500">{editingUser.email}</p>
            </div>

            <form onSubmit={handleSaveRoles} className="space-y-4 p-6">
              <div className="space-y-2">
                {availableRoles.map((roleName) => {
                  const lockedSuperAdmin =
                    roleName === 'super-admin' &&
                    (!isCurrentSuperAdmin || editingUser.id === currentUser?.id)
                  return (
                    <label
                      key={roleName}
                      className="flex cursor-pointer items-center gap-2.5 rounded border border-neutral-200 px-3 py-2 text-sm hover:bg-neutral-50"
                    >
                      <input
                        type="checkbox"
                        checked={draftRoles.includes(roleName)}
                        disabled={lockedSuperAdmin}
                        onChange={() => toggleRole(roleName)}
                        className="h-4 w-4 rounded border-neutral-300 accent-[#cebb8d]"
                      />
                      <span className="font-medium text-neutral-900">{roleName}</span>
                    </label>
                  )
                })}
              </div>

              {getFieldError(fieldErrors, 'roles') ? (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {getFieldError(fieldErrors, 'roles')}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-2 border-t border-neutral-200 pt-4">
                <AdminButton variant="outline" onClick={() => setEditingUser(null)}>
                  {t('common.cancel')}
                </AdminButton>
                <AdminButton type="submit" disabled={updateUserRoles.isPending}>
                  {updateUserRoles.isPending ? t('common.saving') : t('common.save')}
                </AdminButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
