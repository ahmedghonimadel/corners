import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import {
  useBlogPostQuery,
  useCreateBlogPost,
  useUpdateBlogPost,
} from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminTextarea,
  FormField,
} from '../components/AdminUI'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { Locale, TranslatableText } from '../types'
import { can } from '../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

export default function BlogPostFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id && id !== 'new')
  const { t } = useTranslation('admin')
  const { localizePath } = useLocale()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { data: user } = useMe()

  const canModify = isEdit ? can(user, 'blog.update') : can(user, 'blog.create')
  const { data: post, isLoading } = useBlogPostQuery(isEdit ? id : undefined, isEdit)
  const createPost = useCreateBlogPost()
  const updatePost = useUpdateBlogPost(id ?? '')

  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [showPreview, setShowPreview] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const [handle, setHandle] = useState('')
  const [title, setTitle] = useState<TranslatableText>({ en: '', ar: '' })
  const [excerpt, setExcerpt] = useState<TranslatableText>({ en: '', ar: '' })
  const [body, setBody] = useState<TranslatableText>({ en: '', ar: '' })
  const [image, setImage] = useState('')
  const [author, setAuthor] = useState('')
  const [publishedAt, setPublishedAt] = useState('')

  useEffect(() => {
    if (!post) return
    setHandle(post.handle)
    setTitle({ en: post.title?.en ?? '', ar: post.title?.ar ?? '' })
    setExcerpt({ en: post.excerpt?.en ?? '', ar: post.excerpt?.ar ?? '' })
    setBody({ en: post.body?.en ?? '', ar: post.body?.ar ?? '' })
    setImage(post.image ?? '')
    setAuthor(post.author ?? '')
    setPublishedAt(post.published_at ? post.published_at.slice(0, 16) : '')
  }, [post])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canModify) return
    setFieldErrors({})

    const payload = {
      handle: handle.trim(),
      title: { en: title.en.trim(), ar: title.ar.trim() },
      excerpt: excerpt.en || excerpt.ar ? { en: excerpt.en, ar: excerpt.ar } : null,
      body: { en: body.en, ar: body.ar },
      image: image.trim() || null,
      author: author.trim() || null,
      published_at: publishedAt ? new Date(publishedAt).toISOString() : null,
    }

    try {
      if (isEdit) {
        await updatePost.mutateAsync(payload)
        showToast(t('common.savedSuccess'), 'success')
      } else {
        const created = await createPost.mutateAsync(payload)
        showToast(t('common.createdSuccess'), 'success')
        navigate(localizePath(`/admin/blog-posts/${created.id}`), { replace: true })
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

  const isSaving = createPost.isPending || updatePost.isPending

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isEdit ? t('blog.editPost') : t('blog.newPost')}
        actions={
          <Link
            to={localizePath('/admin/blog-posts')}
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
            label={`${t('blog.titleLabel')} (${activeLocale.toUpperCase()})`}
            htmlFor={`blog-title-${activeLocale}`}
            required={activeLocale === 'en'}
            error={getFieldError(fieldErrors, `title.${activeLocale}`, 'title')}
          >
            <AdminInput
              id={`blog-title-${activeLocale}`}
              dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
              value={title[activeLocale]}
              hasError={Boolean(getFieldError(fieldErrors, `title.${activeLocale}`, 'title'))}
              onChange={(e) =>
                setTitle((prev) => ({ ...prev, [activeLocale]: e.target.value }))
              }
            />
          </FormField>

          <FormField
            label={`${t('blog.excerptLabel')} (${activeLocale.toUpperCase()})`}
            htmlFor={`blog-excerpt-${activeLocale}`}
            error={getFieldError(fieldErrors, `excerpt.${activeLocale}`, 'excerpt')}
          >
            <AdminTextarea
              id={`blog-excerpt-${activeLocale}`}
              rows={3}
              dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
              value={excerpt[activeLocale]}
              onChange={(e) =>
                setExcerpt((prev) => ({ ...prev, [activeLocale]: e.target.value }))
              }
            />
          </FormField>

          <FormField
            label={`${t('blog.bodyLabel')} (${activeLocale.toUpperCase()})`}
            htmlFor={`blog-body-${activeLocale}`}
            required={activeLocale === 'en'}
            error={getFieldError(fieldErrors, `body.${activeLocale}`, 'body')}
          >
            {showPreview ? (
              <div
                className="prose prose-sm min-h-[240px] max-w-none rounded border border-neutral-200 bg-neutral-50 p-4"
                dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(body[activeLocale]) }}
              />
            ) : (
              <AdminTextarea
                id={`blog-body-${activeLocale}`}
                rows={10}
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
              label={t('common.handle')}
              htmlFor="blog-handle"
              required
              error={getFieldError(fieldErrors, 'handle')}
            >
              <AdminInput
                id="blog-handle"
                dir="ltr"
                value={handle}
                hasError={Boolean(getFieldError(fieldErrors, 'handle'))}
                onChange={(e) => setHandle(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('blog.imageLabel')}
              htmlFor="blog-image"
              error={getFieldError(fieldErrors, 'image')}
            >
              <AdminInput
                id="blog-image"
                dir="ltr"
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('blog.authorLabel')}
              htmlFor="blog-author"
              error={getFieldError(fieldErrors, 'author')}
            >
              <AdminInput
                id="blog-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </FormField>

            <FormField
              label={t('blog.publishedAtLabel')}
              htmlFor="blog-published-at"
              error={getFieldError(fieldErrors, 'published_at')}
            >
              <AdminInput
                id="blog-published-at"
                type="datetime-local"
                dir="ltr"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
              />
            </FormField>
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
