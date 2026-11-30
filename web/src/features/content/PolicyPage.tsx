import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { sanitizeHtml } from '@/lib/sanitize'
import { Seo } from '@/components/layout/Seo'
import { usePolicy } from './hooks'

export default function PolicyPage() {
  const { handle } = useParams<{ handle: string }>()
  const { t } = useTranslation('content')
  const { data: policy, isLoading, isError } = usePolicy(handle)

  return (
    <>
      <Seo
        title={policy?.seo?.title || policy?.title || ''}
        description={policy?.seo?.description}
      />
      <section className="section">
        <div className="container">
          <div className="shopify-policy__container mx-auto max-w-[80ch] py-4 lg:py-8">
          {isLoading ? (
            <div className="space-y-4">
              <div className="skeleton mx-auto h-10 w-64" />
              <div className="skeleton h-64 w-full" />
            </div>
          ) : isError || !policy ? (
            <div className="empty-state py-16">
              <p className="h4">{t('policy.notFound')}</p>
            </div>
          ) : (
            <article className="space-y-8">
              <header className="shopify-policy__title text-center">
                <h1 className="h1">{policy.title}</h1>
              </header>
              <div
                className="shopify-policy__body prose"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(policy.body_html) }}
              />
            </article>
          )}
          </div>
        </div>
      </section>
    </>
  )
}
