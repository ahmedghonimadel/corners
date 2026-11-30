import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { MenuItem } from '@/lib/api/types'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { useMenu, useSettings } from '@/lib/queries/storefront'
import { Drawer } from '@/components/ui/Drawer'
import { Icon } from '@/components/ui/Icon'

export type MobileMenuProps = {
  open: boolean
  onClose: () => void
}

function isExternalUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:|tel:|\/\/)/i.test(url)
}

const SOCIAL_LABELS: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  pinterest: 'Pinterest',
  tiktok: 'TikTok',
}

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { t } = useTranslation('common')
  const { locale, switchLocalePath } = useLocale()
  const { data: menuItems = [] } = useMenu('main-menu')
  const { data: settings } = useSettings()

  const [panelHistory, setPanelHistory] = useState<MenuItem[]>([])

  const handleClose = () => {
    setPanelHistory([])
    onClose()
  }

  const activeParent = panelHistory[panelHistory.length - 1]
  const currentItems = activeParent ? activeParent.children : menuItems
  const socialEntries = Object.entries(settings?.social ?? {}).filter(
    ([key, url]) => Boolean(url) && key in SOCIAL_LABELS,
  )

  return (
    <Drawer
      id="header-sidebar-menu"
      open={open}
      onClose={handleClose}
      side="start"
      size="md"
      title={activeParent ? activeParent.title : t('nav.menu')}
      footer={
        <div className="flex flex-col gap-4">
          {socialEntries.length > 0 ? (
            <ul className="social-media" role="list">
              {socialEntries.map(([platform, url]) => (
                <li key={platform}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('footer.followOn', {
                      platform: SOCIAL_LABELS[platform],
                    })}
                    className="tap-area"
                  >
                    <Icon
                      name={platform as 'facebook' | 'instagram' | 'pinterest' | 'tiktok'}
                      size={22}
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex items-center justify-between border-t border-black/10 pt-4 text-sm font-bold">
            <LocalizedLink to="/account" onClick={handleClose} className="hover:opacity-70">
              {t('nav.account')}
            </LocalizedLink>

            <div className="flex items-center gap-3">
              <Link
                to={switchLocalePath('en')}
                onClick={handleClose}
                className={locale === 'en' ? 'underline' : 'opacity-60 hover:opacity-100'}
              >
                {t('footer.english')}
              </Link>
              <span className="text-black/30">|</span>
              <Link
                to={switchLocalePath('ar')}
                onClick={handleClose}
                className={locale === 'ar' ? 'underline' : 'opacity-60 hover:opacity-100'}
              >
                {t('footer.arabic')}
              </Link>
            </div>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {activeParent ? (
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <button
              type="button"
              onClick={() => setPanelHistory((prev) => prev.slice(0, -1))}
              className="inline-flex items-center gap-2 text-sm font-semibold text-black/70 hover:text-black"
            >
              <Icon name="chevron-left" size={7} flipRtl />
              <span>{t('nav.back')}</span>
            </button>

            <LocalizedLink
              to={activeParent.url}
              onClick={handleClose}
              className="text-xs font-bold uppercase tracking-wider text-black/70 hover:text-black"
            >
              {t('nav.viewAll')}
            </LocalizedLink>
          </div>
        ) : null}

        <ul className="flex flex-col gap-4" role="list">
          {currentItems.map((item, idx) => {
            const hasChildren = item.children.length > 0
            const isSale = !activeParent && idx === currentItems.length - 1 && !hasChildren

            if (hasChildren) {
              return (
                <li key={`${item.url}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => setPanelHistory((prev) => [...prev, item])}
                    className="h4 group flex w-full items-center justify-between text-start"
                  >
                    <span>{item.title}</span>
                    <span className="circle-chevron">
                      <Icon name="chevron-right-small" size={5} flipRtl />
                    </span>
                  </button>
                </li>
              )
            }

            return (
              <li key={`${item.url}-${idx}`}>
                {isExternalUrl(item.url) ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleClose}
                    className="h4 block w-full hover:opacity-75"
                  >
                    {item.title}
                  </a>
                ) : (
                  <LocalizedLink
                    to={item.url}
                    onClick={handleClose}
                    className={
                      isSale
                        ? 'h4 block w-full font-bold uppercase text-red-600'
                        : 'h4 block w-full hover:opacity-75'
                    }
                  >
                    {item.title}
                  </LocalizedLink>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </Drawer>
  )
}
