import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'
import { IconButton } from './IconButton'

export type DrawerSide = 'start' | 'end' | 'bottom'
export type DrawerSize = 'sm' | 'md' | 'lg'

export type DrawerProps = {
  open: boolean
  onClose: () => void
  side?: DrawerSide
  size?: DrawerSize
  title?: ReactNode
  header?: ReactNode | null
  ariaLabel?: string
  id?: string
  className?: string
  bodyClassName?: string
  children: ReactNode
  footer?: ReactNode
}

const sizeClasses: Record<DrawerSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
}

export function Drawer({
  open,
  onClose,
  side = 'end',
  size = 'lg',
  title,
  header,
  ariaLabel,
  id,
  className,
  bodyClassName,
  children,
  footer,
}: DrawerProps) {
  const { t } = useTranslation('common')
  const generatedId = useId()
  const titleId = `${id ?? generatedId}-title`
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const prevFocused = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (panelRef.current && !panelRef.current.contains(document.activeElement)) {
      panelRef.current.focus()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
      prevFocused?.focus?.()
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') {
    return null
  }

  const positionClass =
    side === 'bottom'
      ? 'inset-x-0 bottom-0 max-h-[90vh] w-full rounded-t-lg'
      : side === 'start'
        ? cn('inset-y-0 start-0 h-full w-full', sizeClasses[size])
        : cn('inset-y-0 end-0 h-full w-full', sizeClasses[size])

  return createPortal(
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={!ariaLabel && title && header === undefined ? titleId : undefined}
      className="fixed inset-0 z-50 flex"
    >
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'fixed z-10 flex flex-col bg-white text-black shadow-[var(--shadow-block)] outline-none',
          positionClass,
          className,
        )}
      >
        {header === null ? null : header !== undefined ? (
          header
        ) : (
          <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
            {title ? (
              <h2 id={titleId} className="h5 font-normal">
                {title}
              </h2>
            ) : (
              <span />
            )}
            <IconButton label={t('nav.close')} onClick={onClose} className="ms-auto">
              <Icon name="close" size={20} />
            </IconButton>
          </div>
        )}

        <div className={cn('flex-1 overflow-y-auto px-6 py-5', bodyClassName)}>
          {children}
        </div>

        {footer ? (
          <div className="border-t border-black/10 bg-white px-6 py-4">{footer}</div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
