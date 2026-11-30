import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { cn } from '@/lib/cn'
import { useLocale } from '@/lib/locale'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Input } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
import { Rating } from '@/components/ui/Rating'
import { Textarea } from '@/components/ui/Textarea'
import { useCreateReview, useProductReviews } from '../api'

export type ProductReviewsProps = {
  handle: string
  rating: {
    average: number
    count: number
  }
}

type ReviewFieldErrors = Partial<
  Record<'rating' | 'author_name' | 'title' | 'body', string>
>

function formatReviewDate(isoDate: string, locale: 'en' | 'ar'): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function ProductReviews({ handle, rating }: ProductReviewsProps) {
  const { t } = useTranslation('catalog')
  const { locale } = useLocale()

  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [selectedRating, setSelectedRating] = useState(0)
  const [authorName, setAuthorName] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [website, setWebsite] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ReviewFieldErrors>({})
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const { data: reviewsPage, isLoading } = useProductReviews(handle, page)
  const createReview = useCreateReview(handle)

  const reviewSchema = z.object({
    rating: z
      .number()
      .int()
      .min(1, t('product.reviews.validation.ratingRequired'))
      .max(5, t('product.reviews.validation.ratingRequired')),
    author_name: z
      .string()
      .trim()
      .min(1, t('product.reviews.validation.authorRequired'))
      .min(2, t('product.reviews.validation.authorMin'))
      .max(100, t('product.reviews.validation.authorMax')),
    title: z
      .string()
      .trim()
      .max(150, t('product.reviews.validation.titleMax'))
      .optional(),
    body: z
      .string()
      .trim()
      .min(1, t('product.reviews.validation.bodyRequired'))
      .min(10, t('product.reviews.validation.bodyMin'))
      .max(2000, t('product.reviews.validation.bodyMax')),
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitSuccess(false)
    setSubmitError(null)

    const result = reviewSchema.safeParse({
      rating: selectedRating,
      author_name: authorName,
      title: title || undefined,
      body,
    })

    if (!result.success) {
      const nextErrors: ReviewFieldErrors = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof ReviewFieldErrors | undefined
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    createReview.mutate(
      {
        rating: result.data.rating,
        author_name: result.data.author_name,
        title: result.data.title,
        body: result.data.body,
        website,
      },
      {
        onSuccess: () => {
          setSubmitSuccess(true)
          setSelectedRating(0)
          setAuthorName('')
          setTitle('')
          setBody('')
          setFormOpen(false)
        },
        onError: () => {
          setSubmitError(t('product.reviews.submitError'))
        },
      },
    )
  }

  const reviews = reviewsPage?.data ?? []
  const meta = reviewsPage?.meta ?? {
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: rating.count,
  }

  return (
    <section
      id="reviews"
      className="border-t border-black/10 py-12 md:py-16"
      aria-labelledby="reviews-heading"
    >
      <div className="container">
        <div className="flex flex-col gap-8">
          {/* Judge.me style summary header */}
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-black/10 pb-6">
            <div className="flex flex-col gap-2">
              <h2 id="reviews-heading" className="h3">
                {t('product.reviews.title')}
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <Rating
                  average={rating.average}
                  count={rating.count}
                  showCount={false}
                  size={18}
                />
                <span className="text-sm text-black/70">
                  {rating.count > 0
                    ? t('product.reviews.basedOn', { count: rating.count })
                    : t('product.reviews.beFirst')}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant={formOpen ? 'outline' : 'secondary'}
              onClick={() => {
                setFormOpen((prev) => !prev)
                setSubmitSuccess(false)
              }}
              aria-expanded={formOpen}
            >
              {formOpen
                ? t('product.reviews.cancelReview')
                : t('product.reviews.writeReview')}
            </Button>
          </div>

          {submitSuccess ? (
            <div
              role="status"
              className="rounded-[var(--rounded-input)] bg-[rgb(var(--success-background))] px-4 py-3 text-sm font-semibold text-[rgb(var(--success-text))]"
            >
              {t('product.reviews.submitSuccess')}
            </div>
          ) : null}

          {/* Write a review form */}
          {formOpen ? (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-5 rounded-[var(--rounded-input)] border border-black/12 bg-black/[0.02] p-6"
            >
              {/* Honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="review-website">Website</label>
                <input
                  id="review-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-black">
                  {t('product.reviews.ratingLabel')}
                </span>
                <div
                  role="radiogroup"
                  aria-label={t('product.reviews.ratingLabel')}
                  className="inline-flex items-center gap-1.5"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = selectedRating >= star
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={selectedRating === star}
                        aria-label={t('product.reviews.starLabel', { count: star })}
                        onClick={() => {
                          setSelectedRating(star)
                          setFieldErrors((prev) => ({ ...prev, rating: undefined }))
                        }}
                        className="p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
                      >
                        <Icon
                          name="star"
                          size={22}
                          className={cn(
                            active
                              ? 'text-[rgb(var(--star-color))]'
                              : 'text-black/20',
                          )}
                        />
                      </button>
                    )
                  })}
                </div>
                {fieldErrors.rating ? (
                  <p className="text-xs text-[rgb(var(--error-text))]" role="alert">
                    {fieldErrors.rating}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  label={t('product.reviews.authorNameLabel')}
                  placeholder={t('product.reviews.authorNamePlaceholder')}
                  value={authorName}
                  onChange={(e) => {
                    setAuthorName(e.target.value)
                    if (fieldErrors.author_name) {
                      setFieldErrors((prev) => ({ ...prev, author_name: undefined }))
                    }
                  }}
                  error={fieldErrors.author_name}
                  required
                />

                <Input
                  label={t('product.reviews.titleLabel')}
                  placeholder={t('product.reviews.titlePlaceholder')}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    if (fieldErrors.title) {
                      setFieldErrors((prev) => ({ ...prev, title: undefined }))
                    }
                  }}
                  error={fieldErrors.title}
                />
              </div>

              <Textarea
                label={t('product.reviews.bodyLabel')}
                placeholder={t('product.reviews.bodyPlaceholder')}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value)
                  if (fieldErrors.body) {
                    setFieldErrors((prev) => ({ ...prev, body: undefined }))
                  }
                }}
                error={fieldErrors.body}
                required
              />

              {submitError ? (
                <p className="text-sm text-[rgb(var(--error-text))]" role="alert">
                  {submitError}
                </p>
              ) : null}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="secondary"
                  loading={createReview.isPending}
                >
                  {createReview.isPending
                    ? t('product.reviews.submitting')
                    : t('product.reviews.submit')}
                </Button>
              </div>
            </form>
          ) : null}

          {/* Reviews list */}
          {isLoading ? (
            <div className="flex flex-col gap-4">
              {[0, 1].map((idx) => (
                <div key={idx} className="skeleton h-28 w-full" aria-hidden="true" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-black/65">{t('product.reviews.basedOn_zero')}</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="flex flex-col gap-3 rounded-[var(--rounded-input)] border border-black/10 p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Rating average={review.rating} showCount={false} size={14} />
                    <time
                      dateTime={review.created_at}
                      className="text-xs text-black/55"
                    >
                      {formatReviewDate(review.created_at, locale)}
                    </time>
                  </div>

                  {review.title ? (
                    <h3 className="text-sm font-bold text-black">{review.title}</h3>
                  ) : null}

                  <p className="text-sm leading-relaxed text-black/80">{review.body}</p>

                  <p className="mt-auto pt-1 text-xs font-semibold text-black/65">
                    {review.author_name}
                  </p>
                </article>
              ))}
            </div>
          )}

          <Pagination
            currentPage={meta.current_page}
            lastPage={meta.last_page}
            onPageChange={setPage}
          />
        </div>
      </div>
    </section>
  )
}
