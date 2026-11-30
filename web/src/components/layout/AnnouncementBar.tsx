import { useEffect, useRef } from 'react'
import { useSettings } from '@/lib/queries/storefront'

const REPEAT_COUNT = 6

export function AnnouncementBar() {
  const { data: settings } = useSettings()
  const barRef = useRef<HTMLElement>(null)

  const messages = settings?.announcement?.messages?.filter(Boolean) ?? []

  useEffect(() => {
    const el = barRef.current
    if (!el || typeof document === 'undefined') {
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--announcement-bar-height', '0px')
      }
      return
    }

    const updateHeight = () => {
      document.documentElement.style.setProperty(
        '--announcement-bar-height',
        `${Math.round(el.getBoundingClientRect().height)}px`,
      )
    }

    updateHeight()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateHeight)
    observer.observe(el)
    return () => observer.disconnect()
  }, [messages.length])

  if (messages.length === 0) {
    return null
  }

  return (
    <aside ref={barRef} className="announcement-bar">
      <div className="announcement-bar__scrolling-list">
        {Array.from({ length: REPEAT_COUNT }).map((_, groupIndex) => (
          <span
            key={groupIndex}
            className="announcement-bar__item"
            aria-hidden={groupIndex > 0 ? true : undefined}
          >
            {messages.map((message, msgIndex) => (
              <span
                key={`${groupIndex}-${msgIndex}`}
                className="inline-flex items-center gap-6"
              >
                <p className="bold text-base">{message}</p>
                <span className="shape-circle" aria-hidden="true" />
              </span>
            ))}
          </span>
        ))}
      </div>
    </aside>
  )
}
