import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import {
  useCollectionQuery,
  useCreateCollection,
  useProductsQuery,
  useSyncCollectionProducts,
  useUpdateCollection,
} from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminTextarea,
  FormField,
  pickLocalizedText,
} from '../components/AdminUI'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { Locale, TranslatableText } from '../types'
import { formatFilsAsAed } from '../utils/money'
import { can } from '../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

interface AssignedProductItem {
  id: number
  handle: string
  title: TranslatableText | string
  price: number
}

export default function CollectionFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id && id !== 'new')
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { data: user } = useMe()

  const canModify = isEdit ? can(user, 'collections.update') : can(user, 'collections.create')

  const { data: collection, isLoading } = useCollectionQuery(isEdit ? id : undefined, isEdit)
  const createCollection = useCreateCollection()
  const updateCollection = useUpdateCollection(id ?? '')
  const syncProducts = useSyncCollectionProducts(id ?? '')

  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [showPreview, setShowPreview] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const [handle, setHandle] = useState('')
  const [title, setTitle] = useState<TranslatableText>({ en: '', ar: '' })
  const [description, setDescription] = useState<TranslatableText>({ en: '', ar: '' })
  const [image, setImage] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [isPublished, setIsPublished] = useState(true)

  const [assignedProducts, setAssignedProducts] = useState<AssignedProductItem[]>([])
  const [productSearch, setProductSearch] = useState('')
  const { data: pickerProducts } = useProductsQuery(
    { q: productSearch.trim(), per_page: 10 },
    canModify && can(user, 'products.view'),
  )

  useEffect(() => {
    if (!collection) return
    setHandle(collection.handle)
    setTitle({ en: collection.title?.en ?? '', ar: collection.title?.ar ?? '' })
    setDescription({
      en: collection.description?.en ?? '',
      ar: collection.description?.ar ?? '',
    })
    setImage(collection.image ?? '')
    setSortOrder(String(collection.sort_order ?? 0))
    setIsPublished(Boolean(collection.is_published))

    const sorted = [...(collection.products ?? [])].sort(
      (a, b) => (a.pivot?.position ?? 0) - (b.pivot?.position ?? 0),
    )
    setAssignedProducts(
      sorted.map((p) => ({
        id: p.id,
        handle: p.handle,
        title: p.title,
        price: p.price,
      })),
    )
  }, [collection])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canModify) return
    setFieldErrors({})

    const payload = {
      handle: handle.trim(),
      title: { en: title.en.trim(), ar: title.ar.trim() },
      description:
        description.en || description.ar
          ? { en: description.en, ar: description.ar }
          : null,
      image: image.trim() || null,
      sort_order: Number.parseInt(sortOrder, 10) || 0,
      is_published: isPublished,
      product_ids: assignedProducts.map((p) => p.id),
    }

    try {
      if (isEdit) {
        await updateCollection.mutateAsync(payload)
        await syncProducts.mutateAsync(
          assignedProducts.map((p, index) => ({ id: p.id, position: index })),
        )
        showToast(t('common.savedSuccess'), 'success')
      } else {
        const created = await createCollection.mutateAsync(payload)
        showToast(t('common.createdSuccess'), 'success')
        navigate(localizePath(`/admin/collections/${created.id}`), { replace: true })
      }
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  const addProduct = (product: AssignedProductItem) => {
    if (assignedProducts.some((item) => item.id === product.id)) return
    setAssignedProducts((prev) => [...prev, product])
  }

  const removeProduct = (productId: number) => {
    setAssignedProducts((prev) => prev.filter((item) => item.id !== productId))
  }

  const moveProduct = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= assignedProducts.length) return
    setAssignedProducts((prev) => {
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return next
    })
  }

  const handleSaveProductOrderOnly = async () => {
    if (!isEdit) return
    try {
      await syncProducts.mutateAsync(
        assignedProducts.map((p, index) => ({ id: p.id, position: index })),
      )
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  if (isEdit && isLoading) {
    return <AdminLoadingState />
  }

  const isSaving =
    createCollection.isPending || updateCollection.isPending || syncProducts.isPending
  const assignedIds = new Set(assignedProducts.map((p) => p.id))
  const availableToPick = (pickerProducts?.data ?? []).filter((p) => !assignedIds.has(p.id))

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isEdit ? t('collections.editCollection') : t('collections.newCollection')}
        actions={
          <Link
            to={localizePath('/admin/collections')}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            {t('common.back')}
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <AdminCard className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <LocaleTabs
                activeLocale={activeLocale}
                onChange={setActiveLocale}
                fieldErrors={fieldErrors}
              />
              <AdminButton
                variant="outline"
                size="sm"
                onClick={() => setShowPreview((prev) => !prev)}
              >
                {showPreview ? t('common.htmlEditor') : t('common.sanitizedPreview')}
              </AdminButton>
            </div>

            <FormField
              label={`${t('collections.titleLabel')} (${activeLocale.toUpperCase()})`}
              htmlFor={`collection-title-${activeLocale}`}
              required={activeLocale === 'en'}
              error={getFieldError(fieldErrors, `title.${activeLocale}`, 'title')}
            >
              <AdminInput
                id={`collection-title-${activeLocale}`}
                dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                value={title[activeLocale]}
                hasError={Boolean(getFieldError(fieldErrors, `title.${activeLocale}`, 'title'))}
                onChange={(e) =>
                  setTitle((prev) => ({ ...prev, [activeLocale]: e.target.value }))
                }
              />
            </FormField>

            <FormField
              label={`${t('collections.descriptionLabel')} (${activeLocale.toUpperCase()})`}
              htmlFor={`collection-desc-${activeLocale}`}
              error={getFieldError(fieldErrors, `description.${activeLocale}`, 'description')}
            >
              {showPreview ? (
                <div
                  className="prose prose-sm min-h-[140px] max-w-none rounded border border-neutral-200 bg-neutral-50 p-3"
                  dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(description[activeLocale]),
                  }}
                />
              ) : (
                <AdminTextarea
                  id={`collection-desc-${activeLocale}`}
                  rows={5}
                  dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                  value={description[activeLocale]}
                  onChange={(e) =>
                    setDescription((prev) => ({
                      ...prev,
                      [activeLocale]: e.target.value,
                    }))
                  }
                />
              )}
            </FormField>
          </AdminCard>

          <AdminCard className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                className="text-lg font-semibold text-neutral-950"
                style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
              >
                {t('collections.productsPickerTitle')} ({assignedProducts.length})
              </h2>
              {isEdit && canModify ? (
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={syncProducts.isPending}
                  onClick={handleSaveProductOrderOnly}
                >
                  {t('common.save')}
                </AdminButton>
              ) : null}
            </div>

            {canModify ? (
              <div className="space-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-4">
                <label htmlFor="collection-product-search" className="text-xs font-semibold text-neutral-700">
                  {t('collections.availableProducts')}
                </label>
                <AdminInput
                  id="collection-product-search"
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder={t('collections.addProductPlaceholder')}
                />
                {availableToPick.length > 0 ? (
                  <ul className="max-h-44 divide-y divide-neutral-200 overflow-y-auto rounded border border-neutral-200 bg-white">
                    {availableToPick.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-neutral-900">
                            {pickLocalizedText(p.title, locale)}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {formatFilsAsAed(p.price, locale)}
                          </p>
                        </div>
                        <AdminButton
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            addProduct({
                              id: p.id,
                              handle: p.handle,
                              title: p.title,
                              price: p.price,
                            })
                          }
                        >
                          {t('common.add')}
                        </AdminButton>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {assignedProducts.length === 0 ? (
              <p className="text-sm text-neutral-500">{t('collections.noProductsAssigned')}</p>
            ) : (
              <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
                {assignedProducts.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-neutral-100 text-xs font-semibold text-neutral-600">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-neutral-900">
                          {pickLocalizedText(item.title, locale)}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {item.handle} · {formatFilsAsAed(item.price, locale)}
                        </p>
                      </div>
                    </div>
                    {canModify ? (
                      <div className="flex items-center gap-1.5">
                        <AdminButton
                          variant="outline"
                          size="sm"
                          disabled={idx === 0}
                          onClick={() => moveProduct(idx, -1)}
                        >
                          {t('common.moveUp')}
                        </AdminButton>
                        <AdminButton
                          variant="outline"
                          size="sm"
                          disabled={idx === assignedProducts.length - 1}
                          onClick={() => moveProduct(idx, 1)}
                        >
                          {t('common.moveDown')}
                        </AdminButton>
                        <AdminButton
                          variant="danger"
                          size="sm"
                          onClick={() => removeProduct(item.id)}
                        >
                          {t('common.remove')}
                        </AdminButton>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard className="p-6 space-y-4">
            <FormField
              label={t('common.handle')}
              htmlFor="collection-handle"
              required
              error={getFieldError(fieldErrors, 'handle')}
            >
              <AdminInput
                id="collection-handle"
                dir="ltr"
                value={handle}
                hasError={Boolean(getFieldError(fieldErrors, 'handle'))}
                onChange={(e) => setHandle(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('collections.imageLabel')}
              htmlFor="collection-image"
              error={getFieldError(fieldErrors, 'image')}
            >
              <AdminInput
                id="collection-image"
                dir="ltr"
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('collections.sortOrder')}
              htmlFor="collection-sort"
              error={getFieldError(fieldErrors, 'sort_order')}
            >
              <AdminInput
                id="collection-sort"
                type="number"
                min="0"
                dir="ltr"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </FormField>

            <label className="flex cursor-pointer items-center gap-2 pt-2 text-sm font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 accent-[#400112]"
              />
              <span>{t('collections.isPublished')}</span>
            </label>
          </AdminCard>

          {canModify ? (
            <AdminButton type="submit" disabled={isSaving} className="w-full">
              {isSaving
                ? t('common.saving')
                : isEdit
                  ? t('common.save')
                  : t('common.create')}
            </AdminButton>
          ) : null}
        </div>
      </form>
    </div>
  )
}
