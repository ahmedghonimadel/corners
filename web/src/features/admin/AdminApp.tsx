import { lazy, Suspense, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Seo } from '@/components/layout/Seo'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { AdminLayout } from './components/AdminLayout'
import { AdminLoadingState, ForbiddenScreen } from './components/AdminUI'
import { ToastProvider } from './components/ToastContext'
import { can, type AdminPermission } from './utils/permissions'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ProductsPage = lazy(() => import('./pages/ProductsPage'))
const ProductFormPage = lazy(() => import('./pages/ProductFormPage'))
const CollectionsPage = lazy(() => import('./pages/CollectionsPage'))
const CollectionFormPage = lazy(() => import('./pages/CollectionFormPage'))
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'))
const PagesListPage = lazy(() => import('./pages/PagesListPage'))
const PageFormPage = lazy(() => import('./pages/PageFormPage'))
const BlogPostsPage = lazy(() => import('./pages/BlogPostsPage'))
const BlogPostFormPage = lazy(() => import('./pages/BlogPostFormPage'))
const MenusPage = lazy(() => import('./pages/MenusPage'))
const HomeSectionsPage = lazy(() => import('./pages/HomeSectionsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'))
const FormSubmissionsPage = lazy(() => import('./pages/FormSubmissionsPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const RolesPage = lazy(() => import('./pages/RolesPage'))
const OrderConfirmationsPage = lazy(() => import('./pages/OrderConfirmationsPage'))
const AbandonedCartsPage = lazy(() => import('./pages/AbandonedCartsPage'))
const LeadsPage = lazy(() => import('./pages/LeadsPage'))

function PermissionGate({
  permission,
  children,
}: {
  permission: AdminPermission
  children: ReactNode
}) {
  const { data: user } = useMe()
  if (!can(user, permission)) {
    return <ForbiddenScreen requiredPermission={permission} showDashboardLink />
  }
  return <>{children}</>
}

export default function AdminApp() {
  const { t } = useTranslation('admin')
  const { localizePath } = useLocale()
  const location = useLocation()
  const { data: user, isLoading } = useMe()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f9f8f5]">
        <Seo title={t('brand.subtitle')} noIndex />
        <AdminLoadingState />
      </div>
    )
  }

  if (!user) {
    const currentPath = `${location.pathname}${location.search}${location.hash}`
    const loginPath = localizePath('/account/login')
    return (
      <Navigate
        to={`${loginPath}?redirect=${encodeURIComponent(currentPath)}`}
        state={{ from: currentPath }}
        replace
      />
    )
  }

  if (!can(user, 'dashboard.view')) {
    return (
      <div className="min-h-screen bg-[#f9f8f5]">
        <Seo title={t('guard.forbiddenTitle')} noIndex />
        <ForbiddenScreen requiredPermission="dashboard.view" />
      </div>
    )
  }

  return (
    <ToastProvider>
      <Seo title={t('brand.subtitle')} noIndex />
      <AdminLayout user={user}>
        <Suspense fallback={<AdminLoadingState />}>
          <Routes>
            <Route
              index
              element={
                <PermissionGate permission="dashboard.view">
                  <DashboardPage />
                </PermissionGate>
              }
            />
            <Route
              path="products"
              element={
                <PermissionGate permission="products.view">
                  <ProductsPage />
                </PermissionGate>
              }
            />
            <Route
              path="products/new"
              element={
                <PermissionGate permission="products.create">
                  <ProductFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="products/:id"
              element={
                <PermissionGate permission="products.update">
                  <ProductFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="collections"
              element={
                <PermissionGate permission="collections.view">
                  <CollectionsPage />
                </PermissionGate>
              }
            />
            <Route
              path="collections/new"
              element={
                <PermissionGate permission="collections.create">
                  <CollectionFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="collections/:id"
              element={
                <PermissionGate permission="collections.update">
                  <CollectionFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="reviews"
              element={
                <PermissionGate permission="reviews.moderate">
                  <ReviewsPage />
                </PermissionGate>
              }
            />
            <Route
              path="pages"
              element={
                <PermissionGate permission="pages.view">
                  <PagesListPage />
                </PermissionGate>
              }
            />
            <Route
              path="pages/new"
              element={
                <PermissionGate permission="pages.create">
                  <PageFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="pages/:id"
              element={
                <PermissionGate permission="pages.update">
                  <PageFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="blog-posts"
              element={
                <PermissionGate permission="blog.view">
                  <BlogPostsPage />
                </PermissionGate>
              }
            />
            <Route
              path="blog-posts/new"
              element={
                <PermissionGate permission="blog.create">
                  <BlogPostFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="blog-posts/:id"
              element={
                <PermissionGate permission="blog.update">
                  <BlogPostFormPage />
                </PermissionGate>
              }
            />
            <Route
              path="menus"
              element={
                <PermissionGate permission="menus.update">
                  <MenusPage />
                </PermissionGate>
              }
            />
            <Route
              path="home-sections"
              element={
                <PermissionGate permission="home.update">
                  <HomeSectionsPage />
                </PermissionGate>
              }
            />
            <Route
              path="settings"
              element={
                <PermissionGate permission="settings.update">
                  <SettingsPage />
                </PermissionGate>
              }
            />
            <Route
              path="orders"
              element={
                <PermissionGate permission="orders.view">
                  <OrdersPage />
                </PermissionGate>
              }
            />
            <Route
              path="orders/:id"
              element={
                <PermissionGate permission="orders.view">
                  <OrderDetailPage />
                </PermissionGate>
              }
            />
            <Route
              path="forms"
              element={
                <PermissionGate permission="forms.view">
                  <FormSubmissionsPage />
                </PermissionGate>
              }
            />
            <Route
              path="order-confirmations"
              element={
                <PermissionGate permission="orders.confirm">
                  <OrderConfirmationsPage />
                </PermissionGate>
              }
            />
            <Route
              path="abandoned-carts/*"
              element={
                <PermissionGate permission="carts.view">
                  <AbandonedCartsPage />
                </PermissionGate>
              }
            />
            <Route
              path="leads/*"
              element={
                <PermissionGate permission="leads.view">
                  <LeadsPage />
                </PermissionGate>
              }
            />
            <Route
              path="users"
              element={
                <PermissionGate permission="users.view">
                  <UsersPage />
                </PermissionGate>
              }
            />
            <Route
              path="roles"
              element={
                <PermissionGate permission="roles.manage">
                  <RolesPage />
                </PermissionGate>
              }
            />
            <Route path="*" element={<Navigate to={localizePath('/admin')} replace />} />
          </Routes>
        </Suspense>
      </AdminLayout>
    </ToastProvider>
  )
}
