import { useState } from 'react'
import { Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'
import { AnnouncementBar } from './AnnouncementBar'
import { CartDrawer } from './CartDrawer'
import { Footer } from './Footer'
import { Header } from './Header'
import { MobileMenu } from './MobileMenu'
import { PrivacyBanner } from './PrivacyBanner'
import { SearchDrawer } from './SearchDrawer'
import { TextWithIcons } from './TextWithIcons'
import { WhatsAppButton } from './WhatsAppButton'

export function StoreLayout() {
  const { t } = useTranslation('common')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded focus:bg-black focus:px-4 focus:py-2 focus:text-white"
      >
        {t('a11y.skipToContent')}
      </a>

      <AnnouncementBar />

      <Header
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <SearchDrawer
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />

      <CartDrawer />

      <main id="main" role="main" className="flex-1">
        <Outlet />
      </main>

      <TextWithIcons />
      <Footer />
      <WhatsAppButton />
      <PrivacyBanner />
    </div>
  )
}
