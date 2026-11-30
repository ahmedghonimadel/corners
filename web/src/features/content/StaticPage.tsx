import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { sanitizeHtml } from '@/lib/sanitize'
import { Seo } from '@/components/layout/Seo'
import { usePage } from './hooks'
import { CareersForm, ComplaintForm, InfluencerForm } from './components/DynamicForms'

function renderFormByHandle(handle: string | undefined) {
  switch (handle) {
    case 'have-a-complaint':
      return <ComplaintForm key="have-a-complaint" />
    case 'careers':
      return <CareersForm key="careers" />
    case 'influencers-collaborations':
      return <InfluencerForm key="influencers-collaborations" />
    default:
      return null
  }
}

export default function StaticPage() {
  const { handle } = useParams<{ handle: string }>()
  const { t } = useTranslation('content')
  const { data: page, isLoading, isError } = usePage(handle)

  const embeddedForm = renderFormByHandle(handle)

  const fallbackTitle =
    handle === 'have-a-complaint'
      ? t('forms.complaint.title')
      : handle === 'careers'
        ? t('forms.careers.title')
        : handle === 'influencers-collaborations'
          ? t('forms.influencer.title')
          : ''

  const title = page?.seo?.title || page?.title || fallbackTitle

  return (
    <>
      <Seo title={title} description={page?.seo?.description} />
      <section className="section">
        <div className="container">
          <div className="page-spacer mx-auto max-w-[80ch] py-4">
            {isLoading ? (
              <div className="space-y-4">
                <div className="skeleton mx-auto h-10 w-64" />
                <div className="skeleton h-48 w-full" />
              </div>
            ) : isError && !embeddedForm ? (
              <div className="empty-state py-16">
                <p className="h4">{t('page.notFound')}</p>
              </div>
            ) : (
              <div className="page space-y-8">
                {page ? (
                  <>
                    <h1 className="h1 text-center">{page.title}</h1>
                    {page.body_html ? (
                      <div
                        className="prose"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.body_html) }}
                      />
                    ) : null}
                  </>
                ) : (
                  <h1 className="h1 text-center">{fallbackTitle}</h1>
                )}

                {embeddedForm}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
