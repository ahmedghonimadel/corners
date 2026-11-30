import type { HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import { Rating } from '@/components/ui/Rating'
import { SmartLink } from '../SmartLink'
import { readLocalizedString, readNumber } from '../utils'

export function RichTextSection({ section }: { section: HomeSection }) {
  const { locale } = useLocale()
  const heading = readLocalizedString(section.settings.heading, locale)
  const text = readLocalizedString(section.settings.text, locale)
  const buttonText = readLocalizedString(section.settings.button_text, locale)
  const buttonUrl =
    typeof section.settings.button_url === 'string' ? section.settings.button_url : ''
  const ratingAverage = readNumber(section.settings.rating_average, 0)
  const ratingCount = readNumber(section.settings.rating_count, 0)

  if (!heading && !text && !buttonText && ratingAverage <= 0) {
    return null
  }

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container">
          <div className="max-w-[780px] mx-auto text-center prose">
            {heading ? <h2 className="h2">{heading}</h2> : null}

            {ratingAverage > 0 ? (
              <div className="mt-4 flex justify-center">
                <Rating average={ratingAverage} count={ratingCount} size={18} />
              </div>
            ) : null}

            {text ? (
              <div
                className="mt-4 text-black/80"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
              />
            ) : null}

            {buttonText && buttonUrl ? (
              <div className="mt-6">
                <SmartLink to={buttonUrl} className="button button--lg">
                  {buttonText}
                </SmartLink>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
