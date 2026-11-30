import { useEffect, useRef, useState } from 'react'
import type { HomeSection } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { useLocale } from '@/lib/locale'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { readLocalizedString, resolveMediaUrl } from '../utils'

type StoryBlock = {
  image: string
  heading: string
  text: string
}

function parseStoryItems(rawItems: unknown, locale: 'en' | 'ar'): StoryBlock[] {
  if (!Array.isArray(rawItems)) return []
  return rawItems
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const block = item as Record<string, unknown>
      const image = resolveMediaUrl(block.image)
      const heading = readLocalizedString(block.heading, locale)
      const text = readLocalizedString(block.text, locale)
      if (!image && !heading && !text) return null
      return { image, heading, text }
    })
    .filter((item): item is StoryBlock => item !== null)
}

export function ImagesWithTextScrollingSection({
  section,
}: {
  section: HomeSection
}) {
  const { locale } = useLocale()
  const items = parseStoryItems(section.settings.items, locale)
  const [activeIndex, setActiveIndex] = useState(0)
  const blockRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    if (items.length <= 1 || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-story-index'))
            if (Number.isFinite(idx)) {
              setActiveIndex(idx)
            }
          }
        }
      },
      {
        rootMargin: '-35% 0px -35% 0px',
        threshold: 0.1,
      },
    )

    blockRefs.current.forEach((node) => {
      if (node) observer.observe(node)
    })

    return () => observer.disconnect()
  }, [items.length])

  if (items.length === 0) return null

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container container--narrow">
          {/* Mobile layout */}
          <div className="images-scrolling-mobile grid gap-10">
            {items.map((item, idx) => (
              <div key={idx} className="images-scrolling-mobile__item">
                {item.image ? (
                  <ResponsiveImage
                    src={item.image}
                    alt={item.heading}
                    sizes="(max-width: 740px) 100vw, 650px"
                    className="w-full rounded-sm object-cover aspect-square"
                  />
                ) : null}
                <div className="prose mt-2">
                  {item.heading ? <p className="h1">{item.heading}</p> : null}
                  {item.text ? <p className="mt-3 text-black/80">{item.text}</p> : null}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop sticky-media scrolling layout */}
          <div className="images-scrolling-desktop">
            <div className="flex flex-col">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  ref={(el) => {
                    blockRefs.current[idx] = el
                  }}
                  data-story-index={idx}
                  className={cn(
                    'min-h-[55vh] flex flex-col justify-center py-8 transition-opacity duration-500',
                    idx === activeIndex ? 'opacity-100' : 'opacity-30',
                  )}
                >
                  <div className="prose">
                    {item.heading ? <p className="h1">{item.heading}</p> : null}
                    {item.text ? (
                      <p className="mt-4 text-black/80 text-base">{item.text}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="images-scrolling-desktop__media-wrapper">
              <div className="relative overflow-hidden rounded-sm aspect-square bg-[#f8f8f8]">
                {items.map((item, idx) => (
                  <ResponsiveImage
                    key={`${item.image}-${idx}`}
                    src={item.image}
                    alt={item.heading}
                    sizes="(max-width: 740px) 100vw, 650px"
                    className={cn(
                      'absolute inset-0 w-full h-full object-cover transition-opacity duration-500',
                      idx === activeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none',
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
