import { useEffect, useRef, useState } from 'react'
import type { HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SmartLink } from '../SmartLink'
import { readLocalizedString, resolveMediaUrl } from '../utils'

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function RevealedImageOnScrollSection({
  section,
}: {
  section: HomeSection
}) {
  const { locale } = useLocale()
  const containerRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0))

  const image = resolveMediaUrl(section.settings.image)
  const mobileImage = resolveMediaUrl(section.settings.mobile_image) || image
  const heading = readLocalizedString(section.settings.heading, locale)
  const text = readLocalizedString(section.settings.text, locale)
  const buttonText = readLocalizedString(section.settings.button_text, locale)
  const buttonUrl =
    typeof section.settings.button_url === 'string' ? section.settings.button_url : ''

  useEffect(() => {
    if (prefersReducedMotion()) return

    let rafId = 0

    const updateProgress = () => {
      rafId = 0
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight)
      const raw = -rect.top / scrollable
      const clamped = Math.max(0, Math.min(1, raw))
      setProgress(clamped)
    }

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress)
      }
    }

    updateProgress()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [])

  if (!image && !mobileImage) return null

  const topBottomInset = 37 * (1 - progress)
  const sideInset = 37 * (1 - progress)
  const bottomInset = 41 * (1 - progress)
  const clipPath = `inset(${topBottomInset.toFixed(2)}% ${sideInset.toFixed(2)}% ${bottomInset.toFixed(2)}%)`

  const renderOverlayContent = (textColorClass: string, isDecorative = false) => (
    <div className={`revealed-image__content-inner prose ${textColorClass}`}>
      {heading ? <p className="h0">{heading}</p> : null}
      {text ? (
        <div
          className="mt-4 text-base sm:text-lg max-w-2xl mx-auto"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
        />
      ) : null}
      {buttonText && buttonUrl ? (
        <div className="mt-6">
          {isDecorative ? (
            <span className="button button--xl">{buttonText}</span>
          ) : (
            <SmartLink to={buttonUrl} className="button button--xl">
              {buttonText}
            </SmartLink>
          )}
        </div>
      ) : null}
    </div>
  )

  return (
    <section className="revealed-image">
      <div ref={containerRef} className="revealed-image__scroller">
        <div className="revealed-image__wrapper">
          <div
            className="revealed-image__image-clipper relative"
            style={{ clipPath }}
          >
            <ResponsiveImage
              src={image || mobileImage}
              alt={heading}
              sizes="100vw"
              className="hidden md:block w-full h-full object-cover"
            />
            <ResponsiveImage
              src={mobileImage}
              alt={heading}
              sizes="100vw"
              className="md:hidden w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-black/25 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <div className="revealed-image__content text-black">
            {renderOverlayContent('text-black', false)}
          </div>

          <div
            aria-hidden="true"
            className="revealed-image__content revealed-image__content--inside text-white"
            style={{ clipPath }}
          >
            {renderOverlayContent('text-white', true)}
          </div>
        </div>
      </div>
    </section>
  )
}
