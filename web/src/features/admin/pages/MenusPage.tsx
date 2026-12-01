import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useMenuQuery,
  useMenusQuery,
  useUpdateMenu,
} from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
  FormField,
} from '../components/AdminUI'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { AdminMenuItem, Locale } from '../types'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

function normalizeMenuItems(items: AdminMenuItem[] | undefined): AdminMenuItem[] {
  if (!Array.isArray(items)) return []
  return items.map((item) => ({
    title: {
      en: item.title?.en ?? '',
      ar: item.title?.ar ?? '',
    },
    url: item.url ?? '',
    children: normalizeMenuItems(item.children),
  }))
}

function createEmptyMenuItem(): AdminMenuItem {
  return {
    title: { en: '', ar: '' },
    url: '/',
    children: [],
  }
}

interface DeleteTarget {
  path: number[]
  label: string
}

function getItemAtPath(items: AdminMenuItem[], path: number[]): AdminMenuItem | undefined {
  let current: AdminMenuItem[] = items
  let node: AdminMenuItem | undefined
  for (const index of path) {
    node = current[index]
    if (!node) return undefined
    current = node.children
  }
  return node
}

function updateItemsAtPath(
  items: AdminMenuItem[],
  path: number[],
  updater: (siblings: AdminMenuItem[], index: number) => AdminMenuItem[],
): AdminMenuItem[] {
  if (path.length === 1) {
    return updater([...items], path[0])
  }
  const [head, ...rest] = path
  return items.map((item, idx) =>
    idx === head
      ? {
          ...item,
          children: updateItemsAtPath(item.children, rest, updater),
        }
      : item,
  )
}

function MenuTreeBranch({
  items,
  parentPath,
  prefixKey,
  depth,
  activeLocale,
  fieldErrors,
  onChangeItem,
  onMoveItem,
  onAddChild,
  onRequestDelete,
}: {
  items: AdminMenuItem[]
  parentPath: number[]
  prefixKey: string
  depth: number
  activeLocale: Locale
  fieldErrors: ValidationErrors
  onChangeItem: (path: number[], next: AdminMenuItem) => void
  onMoveItem: (path: number[], direction: -1 | 1) => void
  onAddChild: (path: number[]) => void
  onRequestDelete: (path: number[], label: string) => void
}) {
  const { t } = useTranslation('admin')

  return (
    <ul className={depth > 0 ? 'mt-3 space-y-3 border-s-2 border-[#400112]/50 ps-4' : 'space-y-4'}>
      {items.map((item, index) => {
        const path = [...parentPath, index]
        const errorBase = `${prefixKey}.${index}`
        const titleError = getFieldError(
          fieldErrors,
          `${errorBase}.title.${activeLocale}`,
          `${errorBase}.title`,
        )
        const urlError = getFieldError(fieldErrors, `${errorBase}.url`)
        const displayLabel = item.title[activeLocale] || item.title.en || item.url || `#${index + 1}`

        return (
          <li
            key={path.join('-')}
            className="rounded-md border border-neutral-200 bg-white p-4 shadow-2xs"
          >
            <div className="grid gap-3 md:grid-cols-12 md:items-start">
              <div className="md:col-span-5">
                <FormField
                  label={
                    activeLocale === 'en' ? t('menus.itemTitleEn') : t('menus.itemTitleAr')
                  }
                  htmlFor={`menu-title-${path.join('-')}-${activeLocale}`}
                  required={activeLocale === 'en'}
                  error={titleError}
                >
                  <AdminInput
                    id={`menu-title-${path.join('-')}-${activeLocale}`}
                    dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                    value={item.title[activeLocale]}
                    hasError={Boolean(titleError)}
                    onChange={(e) =>
                      onChangeItem(path, {
                        ...item,
                        title: { ...item.title, [activeLocale]: e.target.value },
                      })
                    }
                  />
                </FormField>
              </div>

              <div className="md:col-span-4">
                <FormField
                  label={t('menus.itemUrl')}
                  htmlFor={`menu-url-${path.join('-')}`}
                  required
                  error={urlError}
                >
                  <AdminInput
                    id={`menu-url-${path.join('-')}`}
                    dir="ltr"
                    value={item.url}
                    hasError={Boolean(urlError)}
                    onChange={(e) =>
                      onChangeItem(path, {
                        ...item,
                        url: e.target.value,
                      })
                    }
                  />
                </FormField>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5 pt-6 md:col-span-3">
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={index === 0}
                  onClick={() => onMoveItem(path, -1)}
                  title={t('common.moveUp')}
                >
                  ↑
                </AdminButton>
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={index === items.length - 1}
                  onClick={() => onMoveItem(path, 1)}
                  title={t('common.moveDown')}
                >
                  ↓
                </AdminButton>
                {depth < 2 ? (
                  <AdminButton
                    variant="outline"
                    size="sm"
                    onClick={() => onAddChild(path)}
                  >
                    + {t('menus.addChildItem')}
                  </AdminButton>
                ) : null}
                <AdminButton
                  variant="danger"
                  size="sm"
                  onClick={() => onRequestDelete(path, displayLabel)}
                >
                  {t('common.remove')}
                </AdminButton>
              </div>
            </div>

            {item.children.length > 0 ? (
              <MenuTreeBranch
                items={item.children}
                parentPath={path}
                prefixKey={`${errorBase}.children`}
                depth={depth + 1}
                activeLocale={activeLocale}
                fieldErrors={fieldErrors}
                onChangeItem={onChangeItem}
                onMoveItem={onMoveItem}
                onAddChild={onAddChild}
                onRequestDelete={onRequestDelete}
              />
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

export default function MenusPage() {
  const { t } = useTranslation('admin')
  const { showToast } = useToast()

  const { data: menus, isLoading: menusLoading } = useMenusQuery()
  const [selectedHandle, setSelectedHandle] = useState<string>('main-menu')
  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [items, setItems] = useState<AdminMenuItem[]>([])
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  const activeHandle =
    menus && menus.length > 0
      ? menus.some((m) => m.handle === selectedHandle)
        ? selectedHandle
        : menus[0].handle
      : selectedHandle

  const { data: menuDetail, isLoading: detailLoading } = useMenuQuery(
    activeHandle,
    Boolean(activeHandle),
  )
  const updateMenu = useUpdateMenu(activeHandle)

  useEffect(() => {
    if (!menuDetail) return
    setItems(normalizeMenuItems(menuDetail.items))
    setFieldErrors({})
  }, [menuDetail])

  const handleChangeItem = (path: number[], next: AdminMenuItem) => {
    setItems((prev) =>
      updateItemsAtPath(prev, path, (siblings, idx) => {
        siblings[idx] = next
        return siblings
      }),
    )
  }

  const handleMoveItem = (path: number[], direction: -1 | 1) => {
    setItems((prev) =>
      updateItemsAtPath(prev, path, (siblings, idx) => {
        const target = idx + direction
        if (target < 0 || target >= siblings.length) return siblings
        const [moved] = siblings.splice(idx, 1)
        siblings.splice(target, 0, moved)
        return siblings
      }),
    )
  }

  const handleAddChild = (path: number[]) => {
    const target = getItemAtPath(items, path)
    if (!target) return
    handleChangeItem(path, {
      ...target,
      children: [...target.children, createEmptyMenuItem()],
    })
  }

  const handleConfirmRemove = () => {
    if (!deleteTarget) return
    setItems((prev) =>
      updateItemsAtPath(prev, deleteTarget.path, (siblings, idx) => {
        siblings.splice(idx, 1)
        return siblings
      }),
    )
    setDeleteTarget(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFieldErrors({})
    try {
      await updateMenu.mutateAsync(items)
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('menus.title')}
        subtitle={t('menus.subtitle')}
      />

      {menusLoading ? (
        <AdminLoadingState />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <AdminCard className="p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="w-full sm:w-64">
                <FormField label={t('menus.selectMenu')} htmlFor="menu-handle-select">
                  <AdminSelect
                    id="menu-handle-select"
                    value={activeHandle}
                    onChange={(e) => setSelectedHandle(e.target.value)}
                  >
                    {(menus ?? []).map((menu) => (
                      <option key={menu.id} value={menu.handle}>
                        {t(`menus.handles.${menu.handle}`, { defaultValue: menu.handle })}
                      </option>
                    ))}
                  </AdminSelect>
                </FormField>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <LocaleTabs
                  activeLocale={activeLocale}
                  onChange={setActiveLocale}
                  fieldErrors={fieldErrors}
                />
                <AdminButton
                  variant="outline"
                  onClick={() => setItems((prev) => [...prev, createEmptyMenuItem()])}
                >
                  + {t('menus.addTopItem')}
                </AdminButton>
                <AdminButton type="submit" disabled={updateMenu.isPending || detailLoading}>
                  {updateMenu.isPending ? t('common.saving') : t('common.save')}
                </AdminButton>
              </div>
            </div>
          </AdminCard>

          {detailLoading ? (
            <AdminLoadingState />
          ) : items.length === 0 ? (
            <AdminCard className="p-6">
              <AdminEmptyState message={t('menus.noItems')} />
            </AdminCard>
          ) : (
            <MenuTreeBranch
              items={items}
              parentPath={[]}
              prefixKey="items"
              depth={0}
              activeLocale={activeLocale}
              fieldErrors={fieldErrors}
              onChangeItem={handleChangeItem}
              onMoveItem={handleMoveItem}
              onAddChild={handleAddChild}
              onRequestDelete={(path, label) => setDeleteTarget({ path, label })}
            />
          )}
        </form>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        message={t('common.confirmDeleteMessage', {
          name: deleteTarget?.label ?? '',
        })}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmRemove}
      />
    </div>
  )
}
