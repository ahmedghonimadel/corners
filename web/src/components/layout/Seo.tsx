import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocale } from '@/lib/locale'
import { useSettings } from '@/lib/queries/storefront'

export type SeoProps = {
  title?: string
  description?: string | null
  noIndex?: boolean
}

export function Seo({ title, description, noIndex = false }: SeoProps) {
  const { t } = useTranslation('common')
  const { locale, dir } = useLocale()
  const { data: settings } = useSettings()

  const brandName = settings?.brand?.name ?? t('brand.name')
  // Pages whose own title already names the brand keep it once.
  const fullTitle = !title
    ? brandName
    : [brandName, t('brand.name')].some((name) => title.toLowerCase().includes(name.toLowerCase()))
      ? title
      : `${title} | ${brandName}`

  useEffect(() => {
    document.title = fullTitle
    document.documentElement.lang = locale
    document.documentElement.dir = dir

    if (description !== undefined && description !== null) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
      if (!meta) {
        meta = document.createElement('meta')
        meta.name = 'description'
        document.head.appendChild(meta)
      }
      meta.content = description
    }

    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (noIndex) {
      if (!robots) {
        robots = document.createElement('meta')
        robots.name = 'robots'
        document.head.appendChild(robots)
      }
      robots.content = 'noindex, nofollow'
    } else if (robots) {
      robots.remove()
    }
  }, [fullTitle, description, noIndex, locale, dir])

  return null
}
