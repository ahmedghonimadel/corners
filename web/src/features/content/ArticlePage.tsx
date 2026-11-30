import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import { Seo } from '@/components/layout/Seo'
import { Icon } from '@/components/ui/Icon'
import { useBlogPost } from './hooks'

export default function ArticlePage() {
  const { handle } = useParams<{ handle: string }>()
  const { t } = useTranslation('content')
  const { locale } = useLocale()
  const { data: post, isLoading, isError } = useBlogPost(handle)

  return (
    <>
      <Seo title={post?.title || t('blog.title')} description={post?.excerpt} />
      <section className="section">
        <div className="container">
          <div className="mx-auto max-w-[80ch] space-y-8">
            <div>
              <LocalizedLink
                to="/blogs/news"
                className="link-faded inline-flex items-center gap-2 text-sm underline underline-offset-4"
              >
                <Icon name="chevron-left-small" size={6} flipRtl />
                <span>{t('blog.backToBlog')}</span>
              </LocalizedLink>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                <div className="skeleton h-12 w-3/4" />
                <div className="skeleton h-80 w-full" />
                <div className="skeleton h-48 w-full" />
              </div>
            ) : isError || !post ? (
              <div className="empty-state py-16">
                <p className="h4">{t('blog.notFound')}</p>
                <LocalizedLink to="/blogs/news" className="button button--outline">
                  {t('blog.backToBlog')}
                </LocalizedLink>
              </div>
            ) : (
              <article className="article space-y-8">
                <header className="space-y-4 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-black/60">
                    <time dateTime={post.published_at}>
                      {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
                        dateStyle: 'long',
                      }).format(new Date(post.published_at))}
                    </time>
                    {post.author ? (
                      <span>· {t('blog.byAuthor', { author: post.author })}</span>
                    ) : null}
                  </div>
                  <h1 className="h1">{post.title}</h1>
                </header>

                {post.image ? (
                  <div className="overflow-hidden rounded bg-neutral-100">
                    <img
                      src={post.image.url}
                      alt={post.image.alt || post.title}
                      className="max-h-[520px] w-full object-cover"
                    />
                  </div>
                ) : null}

                <div
                  className="prose"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.body_html) }}
                />
              </article>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
