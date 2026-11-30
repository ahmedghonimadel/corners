import { useTranslation } from 'react-i18next'
import { LocalizedLink } from '@/lib/locale'
import { Seo } from '@/components/layout/Seo'
import { Button } from '@/components/ui/Button'

export default function NotFoundPage() {
  const { t } = useTranslation('common')

  return (
    <>
      <Seo title={t('errors.notFoundTitle')} />
      <section className="section">
        <div className="container">
          <div className="empty-state mx-auto max-w-lg py-20 text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-black/50">
              {t('errors.notFoundHeading')}
            </p>
            <h1 className="h1 mt-3">{t('errors.notFoundTitle')}</h1>
            <p className="mt-4 text-base text-black/70">
              {t('errors.notFoundMessage')}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Button asChild variant="primary">
                <LocalizedLink to="/collections/all">
                  {t('errors.continueShopping')}
                </LocalizedLink>
              </Button>
              <Button asChild variant="outline">
                <LocalizedLink to="/">{t('errors.backHome')}</LocalizedLink>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
