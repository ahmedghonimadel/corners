import { useTranslation } from 'react-i18next'
import type { HomeSection } from '@/lib/api/types'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SectionHeader } from '../SectionHeader'
import {
  formatBlogDate,
  readLocalizedString,
  readNumber,
  resolveMediaUrl,
} from '../utils'

export function BlogPostsSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale } = useLocale()

  const rawPosts = section.posts ?? []
  if (rawPosts.length === 0) return null

  const limit = readNumber(section.settings.limit, rawPosts.length)
  const posts = limit > 0 ? rawPosts.slice(0, limit) : rawPosts

  const title = readLocalizedString(section.settings.title, locale)
  const viewAllText =
    readLocalizedString(section.settings.view_all_text, locale) || t('actions.viewAll')
  const viewAllUrl =
    typeof section.settings.view_all_url === 'string' && section.settings.view_all_url
      ? section.settings.view_all_url
      : '/blogs/news'

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container">
          <div className="section-stack">
            <SectionHeader
              title={title}
              viewAllText={viewAllText}
              viewAllUrl={viewAllUrl}
            />

            <div className="blog-posts">
              {posts.map((post) => (
                <article key={post.id} className="blog-post-card group">
                  <LocalizedLink
                    to={`/blogs/news/${post.handle}`}
                    className="blog-post-card__figure bg-[#f8f8f8]"
                  >
                    <ResponsiveImage
                      src={resolveMediaUrl(post.image?.url)}
                      alt={post.image?.alt ?? post.title}
                      sizes="(max-width: 699px) calc(100vw - 40px), (max-width: 999px) calc(100vw / 2 - 48px), calc(min(100vw - 96px, 1440px) / 3)"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </LocalizedLink>

                  <div className="flex flex-col gap-3 sm:gap-4">
                    <h3 className="h3">
                      <LocalizedLink
                        to={`/blogs/news/${post.handle}`}
                        className="hover:opacity-75 transition-opacity"
                      >
                        {post.title}
                      </LocalizedLink>
                    </h3>

                    {post.excerpt ? (
                      <p className="text-black/75 line-clamp-3">{post.excerpt}</p>
                    ) : null}

                    {post.published_at ? (
                      <div className="flex items-center gap-2 text-sm text-black/65">
                        <svg
                          role="presentation"
                          fill="none"
                          focusable="false"
                          strokeWidth={1.5}
                          width={16}
                          height={16}
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                        >
                          <path
                            d="M5.333 1.333v2M10.667 1.333v2M2 6h12"
                            stroke="currentColor"
                            strokeLinecap="round"
                          />
                          <rect
                            x={2}
                            y={2.667}
                            width={12}
                            height={11.333}
                            rx={1.5}
                            stroke="currentColor"
                          />
                        </svg>
                        <time dateTime={post.published_at}>
                          {formatBlogDate(post.published_at, locale)}
                        </time>
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
