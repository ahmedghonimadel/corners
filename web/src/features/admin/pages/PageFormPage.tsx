import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import { useCreatePage, usePageQuery, useUpdatePage } from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
  AdminTextarea,
  FormField,
} from '../components/AdminUI'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { Locale, PageType, TranslatableText } from '../types'
import { can } from '../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

export default function PageFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id && id !== 'new')
  const { t } = useTranslation('admin')
  const { localizePath } = useLocale()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { data: user } = useMe()

  const canModify = isEdit ? can(user, 'pages.update') : can(user, 'pages.create')
  const { data: pageRecord, isLoading } = usePageQuery(isEdit ? id : undefined, isEdit)
  const createPage = useCreatePage()
  const updatePage = useUpdatePage(id ?? '')

  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [showPreview, setShowPreview] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const [type, setType] = useState<PageType>('page')
  const [handle, setHandle] = useState('')
  const [title, setTitle] = useState<TranslatableText>({ en: '', ar: '' })
  const [body, setBody] = useState<TranslatableText>({ en: '', ar: '' })
  const [isPublished, setIsPublished] = useState(true)

  useEffect(() => {
    if (!pageRecord) return
    setType(pageRecord.type)
    setHandle(pageRecord.handle)
    setTitle({ en: pageRecord.title?.en ?? '', ar: pageRecord.title?.ar ?? '' })
    setBody({ en: pageRecord.body?.en ?? '', ar: pageRecord.body?.ar ?? '' })
    setIsPublished(Boolean(pageRecord.is_published))
  }, [pageRecord])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canModify) return
    setFieldErrors({})

    const payload = {
      type,
      handle: handle.trim(),
      title: { en: title.en.trim(), ar: title.ar.trim() },
      body: { en: body.en, ar: body.ar },
      is_published: isPublished,
    }

    try {
      if (isEdit) {
        await updatePage.mutateAsync(payload)
        showToast(t('common.savedSuccess'), 'success')
      } else {
        const created = await createPage.mutateAsync(payload)
        showToast(t('common.createdSuccess'), 'success')
        navigate(localizePath(`/admin/pages/${created.id}`), { replace: true })
      }
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  if (isEdit && isLoading) {
    return <AdminLoadingState />
  }

  const isSaving = createPage.isPending || updatePage.isPending

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isEdit ? t('pages.editPage') : t('pages.newPage')}
        actions={
          <Link
            to={localizePath('/admin/pages')}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            {t('common.back')}
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
        <AdminCard className="space-y-5 p-6 lg:col-span-2">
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
            label={`${t('pages.titleLabel')} (${activeLocale.toUpperCase()})`}
            htmlFor={`page-title-${activeLocale}`}
            required={activeLocale === 'en'}
            error={getFieldError(fieldErrors, `title.${activeLocale}`, 'title')}
          >
            <AdminInput
              id={`page-title-${activeLocale}`}
              dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
              value={title[activeLocale]}
              hasError={Boolean(getFieldError(fieldErrors, `title.${activeLocale}`, 'title'))}
              onChange={(e) =>
                setTitle((prev) => ({ ...prev, [activeLocale]: e.target.value }))
              }
            />
          </FormField>

          <FormField
            label={`${t('pages.bodyLabel')} (${activeLocale.toUpperCase()})`}
            htmlFor={`page-body-${activeLocale}`}
            required={activeLocale === 'en'}
            error={getFieldError(fieldErrors, `body.${activeLocale}`, 'body')}
          >
            {showPreview ? (
              <div
                className="prose prose-sm min-h-[260px] max-w-none rounded border border-neutral-200 bg-neutral-50 p-4"
                dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(body[activeLocale]) }}
              />
            ) : (
              <AdminTextarea
                id={`page-body-${activeLocale}`}
                rows={12}
                dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                value={body[activeLocale]}
                hasError={Boolean(getFieldError(fieldErrors, `body.${activeLocale}`, 'body'))}
                onChange={(e) =>
                  setBody((prev) => ({ ...prev, [activeLocale]: e.target.value }))
                }
              />
            )}
          </FormField>
        </AdminCard>

        <div className="space-y-6">
          <AdminCard className="space-y-4 p-6">
            <FormField
              label={t('pages.typeLabel')}
              htmlFor="page-type"
              error={getFieldError(fieldErrors, 'type')}
            >
              <AdminSelect
                id="page-type"
                value={type}
                onChange={(e) => setType(e.target.value as PageType)}
              >
                <option value="page">{t('pages.typePage')}</option>
                <option value="policy">{t('pages.typePolicy')}</option>
              </AdminSelect>
            </FormField>

            <FormField
              label={t('common.handle')}
              htmlFor="page-handle"
              required
              error={getFieldError(fieldErrors, 'handle')}
            >
              <AdminInput
                id="page-handle"
                dir="ltr"
                value={handle}
                hasError={Boolean(getFieldError(fieldErrors, 'handle'))}
                onChange={(e) => setHandle(e.target.value)}
              />
            </FormField>

            <label className="flex cursor-pointer items-center gap-2 pt-2 text-sm font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 accent-[#400112]"
              />
              <span>{t('pages.isPublished')}</span>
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
