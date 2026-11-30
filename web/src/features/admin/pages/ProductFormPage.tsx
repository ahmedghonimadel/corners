import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import {
  useCollectionsQuery,
  useCreateProduct,
  useDeleteProductImage,
  useProductQuery,
  useReorderProductImages,
  useUpdateProduct,
  useUploadProductImage,
} from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
  AdminTextarea,
  FormField,
  pickLocalizedText,
} from '../components/AdminUI'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { AdminProductImage, Locale, ProductStatus, TranslatableText } from '../types'
import { aedToFils, aedToFilsOrNull, filsToAed } from '../utils/money'
import { can } from '../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

export default function ProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id && id !== 'new')
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { data: user } = useMe()

  const canModify = isEdit ? can(user, 'products.update') : can(user, 'products.create')

  const { data: product, isLoading } = useProductQuery(isEdit ? id : undefined, isEdit)
  const { data: collectionsData } = useCollectionsQuery(
    { per_page: 100 },
    can(user, 'collections.view'),
  )
  const createProduct = useCreateProduct()
  const updateProduct = useUpdateProduct(id ?? '')
  const uploadImage = useUploadProductImage(id ?? '')
  const deleteImage = useDeleteProductImage(id ?? '')
  const reorderImages = useReorderProductImages(id ?? '')

  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [showPreview, setShowPreview] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const [handle, setHandle] = useState('')
  const [title, setTitle] = useState<TranslatableText>({ en: '', ar: '' })
  const [description, setDescription] = useState<TranslatableText>({ en: '', ar: '' })
  const [priceAed, setPriceAed] = useState('0.00')
  const [compareAtAed, setCompareAtAed] = useState('')
  const [stock, setStock] = useState('0')
  const [sku, setSku] = useState('')
  const [vendor, setVendor] = useState('')
  const [productType, setProductType] = useState('')
  const [status, setStatus] = useState<ProductStatus>('active')
  const [tagsInput, setTagsInput] = useState('')
  const [collectionIds, setCollectionIds] = useState<number[]>([])

  const [altEn, setAltEn] = useState('')
  const [altAr, setAltAr] = useState('')
  const [imageToDelete, setImageToDelete] = useState<AdminProductImage | null>(null)

  useEffect(() => {
    if (!product) return
    setHandle(product.handle)
    setTitle({ en: product.title?.en ?? '', ar: product.title?.ar ?? '' })
    setDescription({
      en: product.description?.en ?? '',
      ar: product.description?.ar ?? '',
    })
    setPriceAed(filsToAed(product.price))
    setCompareAtAed(filsToAed(product.compare_at_price))
    setStock(String(product.stock ?? 0))
    setSku(product.sku ?? '')
    setVendor(product.vendor ?? '')
    setProductType(product.product_type ?? '')
    setStatus(product.status ?? 'active')
    setTagsInput((product.tags ?? []).join(', '))
    setCollectionIds(
      product.collection_ids ?? product.collections?.map((c) => c.id) ?? [],
    )
  }, [product])

  const priceFils = aedToFils(priceAed)
  const compareAtFils = aedToFilsOrNull(compareAtAed)

  const toggleCollection = (collectionId: number) => {
    setCollectionIds((prev) =>
      prev.includes(collectionId)
        ? prev.filter((item) => item !== collectionId)
        : [...prev, collectionId],
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canModify) return
    setFieldErrors({})

    const tags = tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    const payload = {
      handle: handle.trim(),
      title: { en: title.en.trim(), ar: title.ar.trim() },
      description:
        description.en || description.ar
          ? { en: description.en, ar: description.ar }
          : null,
      vendor: vendor.trim() || null,
      product_type: productType.trim() || null,
      price: priceFils,
      compare_at_price: compareAtFils,
      stock: Number.parseInt(stock, 10) || 0,
      sku: sku.trim() || null,
      status,
      tags,
      collection_ids: collectionIds,
    }

    try {
      if (isEdit) {
        await updateProduct.mutateAsync(payload)
        showToast(t('common.savedSuccess'), 'success')
      } else {
        const created = await createProduct.mutateAsync(payload)
        showToast(t('common.createdSuccess'), 'success')
        navigate(localizePath(`/admin/products/${created.id}`), { replace: true })
      }
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !isEdit) return

    try {
      await uploadImage.mutateAsync({
        file,
        altEn: altEn.trim() || undefined,
        altAr: altAr.trim() || undefined,
      })
      setAltEn('')
      setAltAr('')
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  const images = [...(product?.images ?? [])].sort((a, b) => a.position - b.position)

  const handleMoveImage = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= images.length) return

    const reordered = [...images]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(targetIndex, 0, moved)

    try {
      await reorderImages.mutateAsync(reordered.map((img) => img.id))
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const handleConfirmDeleteImage = async () => {
    if (!imageToDelete) return
    try {
      await deleteImage.mutateAsync(imageToDelete.id)
      setImageToDelete(null)
      showToast(t('common.deletedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  if (isEdit && isLoading) {
    return <AdminLoadingState />
  }

  const isSaving = createProduct.isPending || updateProduct.isPending
  const collections = collectionsData?.data ?? []

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isEdit ? t('products.editProduct') : t('products.newProduct')}
        actions={
          <Link
            to={localizePath('/admin/products')}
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
              label={`${t('products.titleLabel')} (${activeLocale.toUpperCase()})`}
              htmlFor={`product-title-${activeLocale}`}
              required={activeLocale === 'en'}
              error={getFieldError(fieldErrors, `title.${activeLocale}`, 'title')}
            >
              <AdminInput
                id={`product-title-${activeLocale}`}
                dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                value={title[activeLocale]}
                hasError={Boolean(getFieldError(fieldErrors, `title.${activeLocale}`, 'title'))}
                onChange={(e) =>
                  setTitle((prev) => ({ ...prev, [activeLocale]: e.target.value }))
                }
              />
            </FormField>

            <FormField
              label={`${t('products.descriptionLabel')} (${activeLocale.toUpperCase()})`}
              htmlFor={`product-desc-${activeLocale}`}
              error={getFieldError(fieldErrors, `description.${activeLocale}`, 'description')}
            >
              {showPreview ? (
                <div
                  className="prose prose-sm min-h-[160px] max-w-none rounded border border-neutral-200 bg-neutral-50 p-3"
                  dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(description[activeLocale]),
                  }}
                />
              ) : (
                <AdminTextarea
                  id={`product-desc-${activeLocale}`}
                  rows={6}
                  dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                  value={description[activeLocale]}
                  hasError={Boolean(
                    getFieldError(fieldErrors, `description.${activeLocale}`, 'description'),
                  )}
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
            <h2
              className="text-lg font-semibold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {t('products.imagesTitle')}
            </h2>

            {!isEdit ? (
              <p className="rounded border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-600">
                {t('products.saveFirstForImages')}
              </p>
            ) : (
              <div className="space-y-4">
                {canModify ? (
                  <div className="grid gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-3">
                    <AdminInput
                      placeholder={`${t('products.imageAlt')} (EN)`}
                      value={altEn}
                      onChange={(e) => setAltEn(e.target.value)}
                    />
                    <AdminInput
                      dir="rtl"
                      placeholder={`${t('products.imageAlt')} (AR)`}
                      value={altAr}
                      onChange={(e) => setAltAr(e.target.value)}
                    />
                    <label className="inline-flex cursor-pointer items-center justify-center rounded-md bg-neutral-950 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800">
                      <span>
                        {uploadImage.isPending ? t('products.uploading') : t('products.uploadImages')}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadImage.isPending}
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                ) : null}

                {getFieldError(fieldErrors, 'image') ? (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {getFieldError(fieldErrors, 'image')}
                  </p>
                ) : null}

                {images.length === 0 ? (
                  <p className="text-sm text-neutral-500">{t('products.noImages')}</p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {images.map((img, idx) => (
                      <li
                        key={img.id}
                        className="flex items-center gap-3 rounded-md border border-neutral-200 p-3"
                      >
                        <img
                          src={img.url}
                          alt={pickLocalizedText(img.alt, locale) || handle}
                          className="h-16 w-16 shrink-0 rounded border border-neutral-200 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-neutral-800">
                            #{idx + 1} {pickLocalizedText(img.alt, locale) || img.path}
                          </p>
                          {canModify ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <AdminButton
                                variant="outline"
                                size="sm"
                                disabled={idx === 0 || reorderImages.isPending}
                                onClick={() => handleMoveImage(idx, -1)}
                              >
                                {t('common.moveUp')}
                              </AdminButton>
                              <AdminButton
                                variant="outline"
                                size="sm"
                                disabled={idx === images.length - 1 || reorderImages.isPending}
                                onClick={() => handleMoveImage(idx, 1)}
                              >
                                {t('common.moveDown')}
                              </AdminButton>
                              <AdminButton
                                variant="danger"
                                size="sm"
                                onClick={() => setImageToDelete(img)}
                              >
                                {t('common.delete')}
                              </AdminButton>
                            </div>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard className="p-6 space-y-4">
            <FormField
              label={t('common.handle')}
              htmlFor="product-handle"
              required
              error={getFieldError(fieldErrors, 'handle')}
            >
              <AdminInput
                id="product-handle"
                dir="ltr"
                value={handle}
                hasError={Boolean(getFieldError(fieldErrors, 'handle'))}
                onChange={(e) => setHandle(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('common.status')}
              htmlFor="product-status"
              error={getFieldError(fieldErrors, 'status')}
            >
              <AdminSelect
                id="product-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
              >
                <option value="active">{t('common.active')}</option>
                <option value="draft">{t('common.draft')}</option>
                <option value="archived">{t('common.archived')}</option>
              </AdminSelect>
            </FormField>

            <FormField
              label={t('products.price')}
              htmlFor="product-price"
              required
              hint={t('products.filsHint', { fils: priceFils })}
              error={getFieldError(fieldErrors, 'price')}
            >
              <AdminInput
                id="product-price"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                value={priceAed}
                hasError={Boolean(getFieldError(fieldErrors, 'price'))}
                onChange={(e) => setPriceAed(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('products.compareAtPrice')}
              htmlFor="product-compare-price"
              hint={
                compareAtFils !== null
                  ? t('products.filsHint', { fils: compareAtFils })
                  : undefined
              }
              error={getFieldError(fieldErrors, 'compare_at_price')}
            >
              <AdminInput
                id="product-compare-price"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                value={compareAtAed}
                hasError={Boolean(getFieldError(fieldErrors, 'compare_at_price'))}
                onChange={(e) => setCompareAtAed(e.target.value)}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                label={t('products.stock')}
                htmlFor="product-stock"
                error={getFieldError(fieldErrors, 'stock')}
              >
                <AdminInput
                  id="product-stock"
                  type="number"
                  min="0"
                  dir="ltr"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </FormField>
              <FormField
                label={t('products.sku')}
                htmlFor="product-sku"
                error={getFieldError(fieldErrors, 'sku')}
              >
                <AdminInput
                  id="product-sku"
                  dir="ltr"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                />
              </FormField>
            </div>

            <FormField
              label={t('products.vendor')}
              htmlFor="product-vendor"
              error={getFieldError(fieldErrors, 'vendor')}
            >
              <AdminInput
                id="product-vendor"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('products.productType')}
              htmlFor="product-type"
              error={getFieldError(fieldErrors, 'product_type')}
            >
              <AdminInput
                id="product-type"
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('products.tags')}
              htmlFor="product-tags"
              error={getFieldError(fieldErrors, 'tags')}
            >
              <AdminInput
                id="product-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </FormField>
          </AdminCard>

          <AdminCard className="p-6 space-y-3">
            <h3 className="text-sm font-semibold text-neutral-900">
              {t('products.collectionsLabel')}
            </h3>
            <div className="max-h-56 space-y-2 overflow-y-auto pe-1">
              {collections.map((collection) => (
                <label
                  key={collection.id}
                  className="flex cursor-pointer items-center gap-2 text-sm text-neutral-700"
                >
                  <input
                    type="checkbox"
                    checked={collectionIds.includes(collection.id)}
                    onChange={() => toggleCollection(collection.id)}
                    className="h-4 w-4 rounded border-neutral-300 accent-[#cebb8d]"
                  />
                  <span>{pickLocalizedText(collection.title, locale)}</span>
                </label>
              ))}
            </div>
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

      <ConfirmDialog
        open={Boolean(imageToDelete)}
        message={t('common.confirmDeleteMessage', {
          name: imageToDelete?.path ?? '',
        })}
        isPending={deleteImage.isPending}
        onCancel={() => setImageToDelete(null)}
        onConfirm={handleConfirmDeleteImage}
      />
    </div>
  )
}
