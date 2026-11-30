import { useSettings } from '@/lib/queries/storefront'
import { Icon, type IconName } from '@/components/ui/Icon'

const ICON_MAP: Record<string, IconName> = {
  'picto-box': 'picto-box',
  box: 'picto-box',
  shipping: 'picto-box',
  'picto-customer-support': 'picto-customer-support',
  support: 'picto-customer-support',
  'picto-love': 'picto-love',
  love: 'picto-love',
  heart: 'picto-love',
  'picto-lock': 'picto-lock',
  lock: 'picto-lock',
}

export function TextWithIcons() {
  const { data: settings } = useSettings()
  const items = settings?.text_with_icons ?? []

  if (items.length === 0) {
    return null
  }

  return (
    <section className="section border-t border-black/10 text-black">
      <div className="container">
        <div className="text-with-icons__list">
          {items.map((item, idx) => {
            const iconName = ICON_MAP[item.icon] ?? 'picto-box'
            return (
              <div key={`${item.title}-${idx}`} className="text-with-icons__item">
                <Icon name={iconName} size={24} />
                <div className="flex flex-col gap-1">
                  <p className="h6">{item.title}</p>
                  {item.text ? (
                    <p className="text-sm text-subdued">{item.text}</p>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
