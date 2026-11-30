import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { useCartDrawer } from '@/components/layout/cart-drawer-store'
import { Drawer } from '@/components/ui/Drawer'
import { Spinner } from '@/components/ui/Spinner'

const CartDrawerContent = lazy(() => import('@/features/cart/CartDrawerContent'))

export function CartDrawer() {
  const { t } = useTranslation('common')
  const { isOpen, close } = useCartDrawer()

  return (
    <Drawer
      id="cart-drawer"
      open={isOpen}
      onClose={close}
      side="end"
      size="lg"
      header={null}
      ariaLabel={t('cart.title')}
      bodyClassName="flex-1 overflow-hidden p-0"
    >
      <Suspense
        fallback={
          <div className="flex min-h-[240px] items-center justify-center">
            <Spinner size="md" />
          </div>
        }
      >
        <CartDrawerContent />
      </Suspense>
    </Drawer>
  )
}
