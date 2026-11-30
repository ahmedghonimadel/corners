import type { HomeSection } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SmartLink } from '../SmartLink'
import { readLocalizedString, resolveMediaUrl } from '../utils'

export function ImageWithTextSection({ section }: { section: HomeSection }) {
  const { locale } = useLocale()
  const image = resolveMediaUrl(section.settings.image)
  const heading = readLocalizedString(section.settings.heading, locale)
  const text = readLocalizedString(section.settings.text, locale)
  const buttonText = readLocalizedString(section.settings.button_text, locale)
  const buttonUrl =
    typeof section.settings.button_url === 'string' ? section.settings.button_url : ''
  const imagePosition =
    section.settings.image_position === 'end' ? 'end' : 'start'

  if (!image && !heading && !text) return null

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 md:gap-14">
            {image ? (
              <div
                className={cn(
                  'overflow-hidden rounded-sm bg-[#f8f8f8]',
                  imagePosition === 'end' && 'md:order-last',
                )}
              >
                <ResponsiveImage
                  src={image}
                  alt={heading}
                  sizes="(max-width: 767px) 100vw, 50vw"
                  className="w-full h-full object-cover aspect-[4/3]"
                />
              </div>
            ) : null}

            <div className="prose max-w-xl">
              {heading ? <h2 className="h2">{heading}</h2> : null}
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
      </div>
    </section>
  )
}
