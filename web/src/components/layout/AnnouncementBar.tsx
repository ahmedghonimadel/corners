import { Fragment, useEffect, useRef } from 'react'
import { useSettings } from '@/lib/queries/storefront'

const REPEAT_COUNT = 10
const SCROLLING_SPEED = 12

export function AnnouncementBar() {
  const { data: settings } = useSettings()
  const barRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const firstItemRef = useRef<HTMLSpanElement>(null)

  const messages = settings?.announcement?.messages?.filter(Boolean) ?? []

  useEffect(() => {
    const el = barRef.current
    const listEl = listRef.current
    const itemEl = firstItemRef.current

    if (!el || typeof document === 'undefined') {
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--announcement-bar-height', '0px')
      }
      return
    }

    const updateMetrics = () => {
      document.documentElement.style.setProperty(
        '--announcement-bar-height',
        `${Math.round(el.getBoundingClientRect().height)}px`,
      )

      if (listEl && itemEl) {
        const contentWidth = el.getBoundingClientRect().width
        const itemWidth = itemEl.getBoundingClientRect().width
        if (contentWidth > 0 && itemWidth > 0) {
          const slowFactor = 1 + (Math.min(1600, contentWidth) - 375) / 1225
          const duration = (
            (SCROLLING_SPEED * slowFactor * itemWidth) /
            contentWidth
          ).toFixed(3)
          listEl.style.setProperty('--marquee-animation-duration', `${duration}s`)
        }
      }
    }

    updateMetrics()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateMetrics)
    observer.observe(el)
    if (listEl) observer.observe(listEl)
    return () => observer.disconnect()
  }, [messages.length])

  if (messages.length === 0) {
    return null
  }

  return (
    <aside ref={barRef} className="announcement-bar">
      <div ref={listRef} className="announcement-bar__scrolling-list">
        {Array.from({ length: REPEAT_COUNT }).map((_, groupIndex) => (
          <span
            key={groupIndex}
            ref={groupIndex === 0 ? firstItemRef : undefined}
            className="announcement-bar__item"
            aria-hidden={groupIndex > 0 ? true : undefined}
          >
            {messages.map((message, msgIndex) => (
              <Fragment key={`${groupIndex}-${msgIndex}`}>
                <p className="announcement-bar__text">{message}</p>
                <span className="shape-circle shape--sm" aria-hidden="true" />
              </Fragment>
            ))}
          </span>
        ))}
      </div>
    </aside>
  )
}
