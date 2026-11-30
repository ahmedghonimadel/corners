import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { Image, MenuItem } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { LocalizedLink } from '@/lib/locale'
import { useMenu, useSettings } from '@/lib/queries/storefront'
import { useCart } from '@/features/cart/hooks'
import { useCartDrawer } from '@/components/layout/cart-drawer-store'
import { Icon } from '@/components/ui/Icon'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'

export type HeaderProps = {
  onOpenMobileMenu: () => void
  onOpenSearch: () => void
}

const DEFAULT_LOGO = '/cdn/shop/files/black_logo.png'

function UaeFlagIcon() {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="shrink-0 shadow-[0_2px_3px_rgb(0_0_0/0.1)]"
    >
      <rect width="20" height="20" fill="#ffffff" />
      <rect x="5.5" y="0" width="14.5" height="6.67" fill="#00732f" />
      <rect x="5.5" y="13.33" width="14.5" height="6.67" fill="#000000" />
      <rect x="0" y="0" width="5.5" height="20" fill="#ff0000" />
    </svg>
  )
}

function resolveMenuImage(image: MenuItem['image']): Image | null {
  if (!image) return null
  if (typeof image === 'string') {
    return { url: image, alt: null }
  }
  return image.url ? image : null
}

function isExternalUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:|tel:|\/\/)/i.test(url)
}

function NavMenuLink({
  item,
  className,
  onClick,
}: {
  item: MenuItem
  className?: string
  onClick?: () => void
}) {
  if (isExternalUrl(item.url)) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
      >
        {item.title}
      </a>
    )
  }

  return (
    <LocalizedLink to={item.url} className={className} onClick={onClick}>
      {item.title}
    </LocalizedLink>
  )
}

export function Header({ onOpenMobileMenu, onOpenSearch }: HeaderProps) {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const { data: settings } = useSettings()
  const { data: menuItems = [] } = useMenu('main-menu')
  const { data: cart } = useCart()
  const { open: openCartDrawer } = useCartDrawer()
  const headerRef = useRef<HTMLElement>(null)

  const [isScrolled, setIsScrolled] = useState(false)
  const [openMenu, setOpenMenu] = useState<{ index: number; pathname: string } | null>(
    null,
  )

  const openMenuIndex =
    openMenu && openMenu.pathname === pathname ? openMenu.index : null

  const setOpenMenuIndex = (nextIndex: number | null) => {
    setOpenMenu(nextIndex === null ? null : { index: nextIndex, pathname })
  }

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const el = headerRef.current
    if (!el || typeof document === 'undefined') return

    const updateHeight = () => {
      document.documentElement.style.setProperty(
        '--header-height',
        `${Math.round(el.getBoundingClientRect().height)}px`,
      )
    }

    updateHeight()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateHeight)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (openMenuIndex === null) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [openMenuIndex])

  const brandName = settings?.brand?.name ?? t('brand.name')
  const logoUrl = settings?.brand?.logo || DEFAULT_LOGO
  const itemCount = cart?.item_count ?? 0

  const isFilled = isScrolled || openMenuIndex !== null
  const activeMenuItem = openMenuIndex !== null ? menuItems[openMenuIndex] : undefined
  const activeMenuImage = activeMenuItem ? resolveMenuImage(activeMenuItem.image) : null
  const activeChildImages =
    activeMenuItem?.children
      .map((child) => ({
        title: child.title,
        url: child.url,
        image: resolveMenuImage(child.image),
      }))
      .filter((entry): entry is { title: string; url: string; image: Image } =>
        Boolean(entry.image),
      ) ?? []
  const hasMegaFeatures =
    Boolean(activeMenuItem?.children.some((c) => c.children.length > 0)) ||
    Boolean(activeMenuImage) ||
    activeChildImages.length > 0

  return (
    <header
      ref={headerRef}
      className={cn('store-header', isFilled && 'is-filled')}
      onMouseLeave={() => setOpenMenuIndex(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpenMenuIndex(null)
        }
      }}
    >
      <div className="header__wrapper relative">
        <div className="header__main-nav">
          <div className="header__icon-list">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label={t('nav.openMenu')}
              aria-controls="header-sidebar-menu"
              className="tap-area header__hamburger"
            >
              <Icon name="hamburger" size={22} />
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={t('nav.openSearch')}
              aria-controls="search-drawer"
              className="tap-area header__mobile-search"
            >
              <Icon name="search" size={22} />
            </button>

            <nav className="header__link-list" aria-label={t('nav.menu')}>
              <ul className="header__nav-list" role="list">
                {menuItems.map((item, index) => {
                  const hasChildren = item.children.length > 0
                  const isOpen = openMenuIndex === index

                  if (!hasChildren) {
                    return (
                      <li key={`${item.url}-${index}`} onMouseEnter={() => setOpenMenuIndex(null)}>
                        <NavMenuLink
                          item={item}
                          className="header__nav-link link-faded-reverse"
                        />
                      </li>
                    )
                  }

                  return (
                    <li
                      key={`${item.url}-${index}`}
                      className="relative"
                      onMouseEnter={() => setOpenMenuIndex(index)}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenMenuIndex(isOpen ? null : index)}
                        className="header__nav-link link-faded-reverse inline-flex items-center gap-2.5"
                      >
                        <span>{item.title}</span>
                        <Icon
                          name="chevron-bottom"
                          size={10}
                          className={cn(
                            'transition-transform duration-150',
                            isOpen && 'rotate-180',
                          )}
                        />
                      </button>

                      {isOpen && !hasMegaFeatures ? (
                        <div className="dropdown-menu">
                          <ul className="flex flex-col gap-3" role="list">
                            {item.children.map((child, childIndex) => (
                              <li key={`${child.url}-${childIndex}`}>
                                <NavMenuLink
                                  item={child}
                                  className="group block text-sm"
                                  onClick={() => setOpenMenuIndex(null)}
                                />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </nav>
          </div>
        </div>

        <div className="header__logo">
          <LocalizedLink to="/" className="block">
            <span className="sr-only">{brandName}</span>
            <ResponsiveImage
              src={logoUrl}
              alt={brandName}
              priority
              width={100}
              height={59}
              className="header__logo-image"
            />
          </LocalizedLink>
        </div>

        <div className="header__secondary-nav">
          <div className="header__icon-list">
            <div className="header__country">
              <span className="inline-flex items-center gap-2.5">
                <span className="inline-flex items-center gap-2">
                  <UaeFlagIcon />
                  <span className="bold text-sm">AED د.إ</span>
                </span>
                <Icon name="chevron-bottom" size={10} />
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={t('nav.openSearch')}
              aria-controls="search-drawer"
              className="tap-area header__desktop-action"
            >
              <Icon name="search" size={22} />
            </button>

            <LocalizedLink
              to="/account"
              aria-label={t('nav.openAccount')}
              className="tap-area header__desktop-action"
            >
              <Icon name="account" size={22} />
            </LocalizedLink>

            <button
              type="button"
              onClick={openCartDrawer}
              aria-label={t('nav.openCart')}
              aria-controls="cart-drawer"
              className="relative tap-area"
            >
              <Icon name="cart" size={22} />
              <span className="header__cart-count">
                <span
                  className={cn(
                    'count-bubble transition-opacity',
                    itemCount === 0 && 'opacity-0',
                  )}
                  aria-hidden={itemCount === 0 ? true : undefined}
                >
                  {itemCount}
                </span>
              </span>
            </button>
          </div>
        </div>

        {activeMenuItem && hasMegaFeatures ? (
          <div className="mega-menu">
            <div className="grid grid-cols-12 gap-8">
              <div
                className={cn(
                  activeChildImages.length > 0 || activeMenuImage
                    ? 'col-span-8'
                    : 'col-span-12',
                )}
              >
                <div className="mb-4 flex items-center justify-between border-b border-black/10 pb-3">
                  <NavMenuLink
                    item={activeMenuItem}
                    className="h5 font-normal hover:underline"
                    onClick={() => setOpenMenuIndex(null)}
                  />
                  <NavMenuLink
                    item={{ ...activeMenuItem, title: t('nav.viewAll') }}
                    className="text-xs font-bold uppercase tracking-wider text-black/65 hover:text-black"
                    onClick={() => setOpenMenuIndex(null)}
                  />
                </div>

                <div className="grid grid-cols-3 gap-6">
                  {activeMenuItem.children.map((child, idx) => (
                    <div key={`${child.url}-${idx}`} className="flex flex-col gap-2.5">
                      <NavMenuLink
                        item={child}
                        className="text-sm font-bold hover:opacity-70"
                        onClick={() => setOpenMenuIndex(null)}
                      />
                      {child.children.length > 0 ? (
                        <ul className="flex flex-col gap-2" role="list">
                          {child.children.map((grandchild, gIdx) => (
                            <li key={`${grandchild.url}-${gIdx}`}>
                              <NavMenuLink
                                item={grandchild}
                                className="text-sm text-black/70 hover:text-black"
                                onClick={() => setOpenMenuIndex(null)}
                              />
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              {activeChildImages.length > 0 || activeMenuImage ? (
                <div className="col-span-4 grid grid-cols-2 gap-4">
                  {activeMenuImage ? (
                    <LocalizedLink
                      to={activeMenuItem.url}
                      onClick={() => setOpenMenuIndex(null)}
                      className="group col-span-2 overflow-hidden"
                    >
                      <ResponsiveImage
                        src={activeMenuImage.url}
                        alt={activeMenuImage.alt ?? activeMenuItem.title}
                        className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="mt-2 block text-xs font-bold">
                        {activeMenuItem.title}
                      </span>
                    </LocalizedLink>
                  ) : null}

                  {activeChildImages.slice(0, 2).map((promo, pIdx) => (
                    <LocalizedLink
                      key={`${promo.url}-${pIdx}`}
                      to={promo.url}
                      onClick={() => setOpenMenuIndex(null)}
                      className="group overflow-hidden"
                    >
                      <ResponsiveImage
                        src={promo.image.url}
                        alt={promo.image.alt ?? promo.title}
                        className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="mt-2 block text-xs font-bold">
                        {promo.title}
                      </span>
                    </LocalizedLink>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  )
}
