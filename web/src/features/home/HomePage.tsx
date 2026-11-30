import { useTranslation } from 'react-i18next'
import { Seo } from '@/components/layout/Seo'
import { Button } from '@/components/ui/Button'
import { useHome } from './api'
import { HomeSkeleton } from './HomeSkeleton'
import { HomeSectionRenderer } from './HomeSectionRenderer'
import './home.css'

export default function HomePage() {
  const { t } = useTranslation('home')
  const { data: sections, isLoading, isError, refetch } = useHome()

  return (
    <>
      <Seo title={t('seo.title')} description={t('seo.description')} />
      <h1 className="sr-only">{t('seo.title')}</h1>

      {isLoading ? (
        <HomeSkeleton />
      ) : isError ? (
        <div className="container py-20">
          <div className="empty-state">
            <p className="text-base text-black/75">{t('states.error')}</p>
            <Button onClick={() => void refetch()}>{t('actions.retry')}</Button>
          </div>
        </div>
      ) : !sections || sections.length === 0 ? (
        <div className="container py-20">
          <div className="empty-state">
            <p className="text-base text-black/75">{t('states.empty')}</p>
          </div>
        </div>
      ) : (
        <div className="home-sections">
          {sections.map((section) => (
            <HomeSectionRenderer key={section.id} section={section} />
          ))}
        </div>
      )}
    </>
  )
}
