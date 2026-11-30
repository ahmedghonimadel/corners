import { useId, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

export type AccordionItemProps = {
  title: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  open?: boolean
  onToggle?: (open: boolean) => void
  className?: string
}

export function AccordionItem({
  title,
  children,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  className,
}: AccordionItemProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen
  const panelId = useId()
  const buttonId = useId()

  const handleClick = () => {
    const next = !isOpen
    if (!isControlled) {
      setUncontrolledOpen(next)
    }
    onToggle?.(next)
  }

  return (
    <div className={cn('accordion', className)}>
      <button
        id={buttonId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleClick}
        className="accordion__toggle"
      >
        <span className="font-bold text-black">{title}</span>
        <span
          className={cn(
            'circle-chevron shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
          aria-hidden="true"
        >
          <Icon name="chevron-bottom" size={10} />
        </span>
      </button>
      {isOpen ? (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="accordion__content text-black/80"
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}

export type AccordionEntry = {
  id?: string | number
  title: ReactNode
  content: ReactNode
  defaultOpen?: boolean
}

export type AccordionProps = {
  items?: AccordionEntry[]
  children?: ReactNode
  className?: string
}

export function Accordion({ items, children, className }: AccordionProps) {
  return (
    <div className={cn('divide-y-0', className)}>
      {items
        ? items.map((item, idx) => (
            <AccordionItem
              key={item.id ?? idx}
              title={item.title}
              defaultOpen={item.defaultOpen}
            >
              {item.content}
            </AccordionItem>
          ))
        : children}
    </div>
  )
}
