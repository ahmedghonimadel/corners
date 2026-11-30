import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { Seo } from '@/components/layout/Seo'
import { Pagination } from '@/components/ui/Pagination'
import { Honeypot } from '@/components/ui/Honeypot'
import { extractApiError, getFieldError, type FieldErrors } from '@/features/account/api-errors'
import { FieldErrorText, StatusAlert } from '@/features/account/form-utils'
import { useBlogPosts, useSubmitForm } from './hooks'

export default function BlogPage() {
  const { t } = useTranslation('content')
  const { locale } = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawPage = Number(searchParams.get('page') ?? '1')
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1

  const { data, isLoading } = useBlogPosts(page)
  const subscribe = useSubmitForm('newsletter')

  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const posts = data?.data ?? []
  const meta = data?.meta

  const handleSubscribe = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubscribed(false)
    setFormError(null)
    setFieldErrors({})

    try {
      await subscribe.mutateAsync({ email: email.trim(), website })
      setEmail('')
      setSubscribed(true)
    } catch (error) {
      const parsed = extractApiError(error, t('blog.newsletterError'))
      setFieldErrors(parsed.fieldErrors)
      setFormError(parsed.message)
    }
  }

  const goToPage = (nextPage: number) => {
    setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {})
  }

  return (
    <>
      <Seo title={t('blog.title')} description={t('blog.subtitle')} />
      <div className="blog">
        {/* Blog Banner */}
        <header className="bg-[rgb(var(--footer-background))] py-14 sm:py-20">
          <div className="container">
            <div className="mx-auto max-w-xl space-y-6 text-center">
              <h1 className="h0">{t('blog.title')}</h1>
              <p className="text-base text-black/75">{t('blog.subtitle')}</p>

              <form noValidate onSubmit={handleSubscribe} className="relative space-y-3">
                <Honeypot value={website} onChange={setWebsite} />

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex-1 text-start">
                    <label htmlFor="blog-newsletter-email" className="sr-only">
                      {t('blog.newsletterEmail')}
                    </label>
                    <input
                      id="blog-newsletter-email"
                      type="email"
                      dir="ltr"
                      required
                      placeholder={t('blog.newsletterEmail')}
                      className="input h-12"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={subscribe.isPending}
                    className="button button--xl shrink-0"
                  >
                    {t('blog.newsletterSubmit')}
                  </button>
                </div>

                <FieldErrorText error={getFieldError(fieldErrors, 'email')} />
                {formError ? <StatusAlert variant="error">{formError}</StatusAlert> : null}
                {subscribed ? (
                  <StatusAlert variant="success">{t('blog.newsletterSuccess')}</StatusAlert>
                ) : null}
              </form>
            </div>
          </div>
        </header>

        {/* Posts Grid */}
        <section className="section">
          <div className="container space-y-10">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                <div className="skeleton h-80 w-full" />
                <div className="skeleton h-80 w-full" />
                <div className="skeleton h-80 w-full" />
              </div>
            ) : posts.length === 0 ? (
              <div className="empty-state py-16">
                <p className="h4">{t('blog.empty')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((post, idx) => {
                  const isFeatured = page === 1 && idx === 0
                  return (
                    <article
                      key={post.id}
                      className={`group flex flex-col overflow-hidden rounded border border-black/10 ${
                        isFeatured
                          ? 'bg-[rgb(var(--footer-background))] md:col-span-2 lg:col-span-3 lg:grid lg:grid-cols-12'
                          : 'bg-white'
                      }`}
                    >
                      <LocalizedLink
                        to={`/blogs/news/${encodeURIComponent(post.handle)}`}
                        className={`block overflow-hidden bg-neutral-100 ${
                          isFeatured ? 'aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[340px]' : 'aspect-[16/10]'
                        }`}
                      >
                        {post.image ? (
                          <img
                            src={post.image.url}
                            alt={post.image.alt || post.title}
                            loading={idx < 2 ? 'eager' : 'lazy'}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-sm text-black/30">
                            SHAGHAF HOME
                          </div>
                        )}
                      </LocalizedLink>

                      <div
                        className={`flex flex-1 flex-col justify-between gap-4 p-6 ${
                          isFeatured ? 'lg:col-span-5 lg:p-8' : ''
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-3 text-xs text-black/60">
                            <time dateTime={post.published_at}>
                              {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
                                dateStyle: 'medium',
                              }).format(new Date(post.published_at))}
                            </time>
                            {post.author ? (
                              <span>· {t('blog.byAuthor', { author: post.author })}</span>
                            ) : null}
                          </div>

                          <h2 className={isFeatured ? 'h2' : 'h4'}>
                            <LocalizedLink
                              to={`/blogs/news/${encodeURIComponent(post.handle)}`}
                              className="hover:underline underline-offset-4"
                            >
                              {post.title}
                            </LocalizedLink>
                          </h2>

                          {post.excerpt ? (
                            <p className="line-clamp-3 text-sm text-black/70">{post.excerpt}</p>
                          ) : null}
                        </div>

                        <div>
                          <LocalizedLink
                            to={`/blogs/news/${encodeURIComponent(post.handle)}`}
                            className="link-faded text-sm font-bold underline underline-offset-4"
                          >
                            {t('blog.readMore')}
                          </LocalizedLink>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {meta && meta.last_page > 1 ? (
              <Pagination
                currentPage={meta.current_page}
                lastPage={meta.last_page}
                onPageChange={goToPage}
                className="pt-4"
              />
            ) : null}
          </div>
        </section>
      </div>
    </>
  )
}
