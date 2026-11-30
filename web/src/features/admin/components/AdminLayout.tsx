import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useNavigate } from 'react-router'
import { useLogout } from '@/features/account/hooks'
import type { User } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { can, type AdminPermission } from '../utils/permissions'

interface NavItem {
  to: string
  labelKey: string
  permission: AdminPermission
  end?: boolean
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/admin', labelKey: 'nav.dashboard', permission: 'dashboard.view', end: true },
  { to: '/admin/orders', labelKey: 'nav.orders', permission: 'orders.view' },
  { to: '/admin/order-confirmations', labelKey: 'nav.orderConfirmations', permission: 'orders.confirm' },
  { to: '/admin/abandoned-carts', labelKey: 'nav.abandonedCarts', permission: 'carts.view' },
  { to: '/admin/leads', labelKey: 'nav.leads', permission: 'leads.view' },
  { to: '/admin/products', labelKey: 'nav.products', permission: 'products.view' },
  { to: '/admin/collections', labelKey: 'nav.collections', permission: 'collections.view' },
  { to: '/admin/reviews', labelKey: 'nav.reviews', permission: 'reviews.moderate' },
  { to: '/admin/pages', labelKey: 'nav.pages', permission: 'pages.view' },
  { to: '/admin/blog-posts', labelKey: 'nav.blog', permission: 'blog.view' },
  { to: '/admin/menus', labelKey: 'nav.menus', permission: 'menus.update' },
  { to: '/admin/home-sections', labelKey: 'nav.homeSections', permission: 'home.update' },
  { to: '/admin/settings', labelKey: 'nav.settings', permission: 'settings.update' },
  { to: '/admin/forms', labelKey: 'nav.forms', permission: 'forms.view' },
  { to: '/admin/users', labelKey: 'nav.users', permission: 'users.view' },
  { to: '/admin/roles', labelKey: 'nav.roles', permission: 'roles.manage' },
]

export function AdminLayout({
  user,
  children,
}: {
  user: User
  children: ReactNode
}) {
  const { t } = useTranslation('admin')
  const { locale, localizePath, switchLocalePath } = useLocale()
  const navigate = useNavigate()
  const logout = useLogout()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  const visibleNavItems = NAV_ITEMS.filter((item) => can(user, item.permission))
  const targetLocale = locale === 'en' ? 'ar' : 'en'

  useEffect(() => {
    if (!userMenuOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [userMenuOpen])

  useEffect(() => {
    if (!sidebarOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [sidebarOpen])

  const handleLogout = async () => {
    setUserMenuOpen(false)
    await logout.mutateAsync()
    navigate(localizePath('/account/login'), { replace: true })
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-neutral-950 text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link
          to={localizePath('/admin')}
          onClick={() => setSidebarOpen(false)}
          className="flex flex-col"
        >
          <span
            className="text-lg font-semibold tracking-wide text-[#cebb8d]"
            style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
          >
            {t('brand.title')}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-widest text-neutral-400">
            {t('brand.subtitle')}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label={t('nav.closeMenu')}
          className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {visibleNavItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={localizePath(item.to)}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#cebb8d] text-neutral-950 font-semibold'
                      : 'text-neutral-300 hover:bg-white/10 hover:text-white',
                  ].join(' ')
                }
              >
                {t(item.labelKey)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-4">
        <Link
          to={localizePath('/')}
          className="flex items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <span>{t('nav.viewStorefront')}</span>
        </Link>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#f9f8f5] text-neutral-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] shrink-0 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t('nav.openMenu')}
              className="rounded-md border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-[#cebb8d] focus-visible:outline-none lg:hidden"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 5A.75.75 0 012.75 9h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 9.75zm0 5a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75a.75.75 0 01-.75-.75z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <span className="text-sm font-medium text-neutral-500 lg:hidden">
              {t('brand.title')} — {t('brand.subtitle')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={switchLocalePath(targetLocale)}
              className="rounded-md border border-neutral-200 bg-[#fff8e7] px-3 py-1.5 text-xs font-semibold text-neutral-900 transition-colors hover:border-[#cebb8d]"
            >
              {t('userMenu.switchLanguage')}
            </Link>

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-[#cebb8d] focus-visible:outline-none"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#cebb8d] text-xs font-bold text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[140px] truncate sm:inline">{user.name}</span>
                <svg className="h-4 w-4 text-neutral-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {userMenuOpen ? (
                <div
                  role="menu"
                  className="absolute end-0 mt-2 w-60 rounded-md border border-neutral-200 bg-white py-2 shadow-lg"
                >
                  <div className="border-b border-neutral-100 px-4 py-2">
                    <p className="text-xs text-neutral-500">{t('userMenu.signedInAs')}</p>
                    <p className="truncate text-sm font-semibold text-neutral-950">{user.name}</p>
                    <p className="truncate text-xs text-neutral-500">{user.email}</p>
                    {user.roles.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className="rounded bg-[#fff8e7] px-1.5 py-0.5 text-[10px] font-semibold text-[#8a6d2b]"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={logout.isPending}
                    onClick={handleLogout}
                    className="flex w-full items-center px-4 py-2 text-start text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {t('userMenu.logout')}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
