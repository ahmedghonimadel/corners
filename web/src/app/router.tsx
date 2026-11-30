import { lazy, Suspense, type ComponentType } from 'react'
import { createBrowserRouter, Outlet, ScrollRestoration, type RouteObject } from 'react-router'
import { LocaleSync } from '@/lib/locale'
import { StoreLayout } from '@/components/layout/StoreLayout'
import { Spinner } from '@/components/ui/Spinner'

const HomePage = lazy(() => import('@/features/home/HomePage'))
const CollectionsPage = lazy(() => import('@/features/catalog/CollectionsPage'))
const CollectionPage = lazy(() => import('@/features/catalog/CollectionPage'))
const ProductPage = lazy(() => import('@/features/catalog/ProductPage'))
const SearchPage = lazy(() => import('@/features/catalog/SearchPage'))
const CartPage = lazy(() => import('@/features/cart/CartPage'))
const CheckoutPage = lazy(() => import('@/features/checkout/CheckoutPage'))
const ThankYouPage = lazy(() => import('@/features/checkout/ThankYouPage'))
const LoginPage = lazy(() => import('@/features/account/LoginPage'))
const RegisterPage = lazy(() => import('@/features/account/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('@/features/account/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/features/account/ResetPasswordPage'))
const AccountPage = lazy(() => import('@/features/account/AccountPage'))
const OrderPage = lazy(() => import('@/features/account/OrderPage'))
const ContactPage = lazy(() => import('@/features/content/ContactPage'))
const StaticPage = lazy(() => import('@/features/content/StaticPage'))
const PolicyPage = lazy(() => import('@/features/content/PolicyPage'))
const BlogPage = lazy(() => import('@/features/content/BlogPage'))
const ArticlePage = lazy(() => import('@/features/content/ArticlePage'))
const AdminApp = lazy(() => import('@/features/admin/AdminApp'))
const NotFoundPage = lazy(() => import('@/features/errors/NotFoundPage'))

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center py-16">
      <Spinner size="lg" />
    </div>
  )
}

function withSuspense(Component: ComponentType) {
  return (
    <Suspense fallback={<PageFallback />}>
      <Component />
    </Suspense>
  )
}

function RootShell() {
  return (
    <>
      <LocaleSync />
      <ScrollRestoration />
      <Outlet />
    </>
  )
}

const storefrontChildRoutes: RouteObject[] = [
  { index: true, element: withSuspense(HomePage) },
  { path: 'collections', element: withSuspense(CollectionsPage) },
  { path: 'collections/:handle', element: withSuspense(CollectionPage) },
  { path: 'products/:handle', element: withSuspense(ProductPage) },
  { path: 'collections/:c/products/:handle', element: withSuspense(ProductPage) },
  { path: 'search', element: withSuspense(SearchPage) },
  { path: 'cart', element: withSuspense(CartPage) },
  { path: 'checkout', element: withSuspense(CheckoutPage) },
  { path: 'checkout/thank-you/:number', element: withSuspense(ThankYouPage) },
  { path: 'account/login', element: withSuspense(LoginPage) },
  { path: 'account/register', element: withSuspense(RegisterPage) },
  { path: 'account/forgot-password', element: withSuspense(ForgotPasswordPage) },
  { path: 'account/reset-password', element: withSuspense(ResetPasswordPage) },
  { path: 'account', element: withSuspense(AccountPage) },
  { path: 'account/orders/:number', element: withSuspense(OrderPage) },
  { path: 'pages/contact', element: withSuspense(ContactPage) },
  { path: 'pages/:handle', element: withSuspense(StaticPage) },
  { path: 'policies/:handle', element: withSuspense(PolicyPage) },
  { path: 'blogs/news', element: withSuspense(BlogPage) },
  { path: 'blogs/news/:handle', element: withSuspense(ArticlePage) },
  { path: '*', element: withSuspense(NotFoundPage) },
]

export const routes: RouteObject[] = [
  {
    element: <RootShell />,
    children: [
      {
        path: '/admin/*',
        element: withSuspense(AdminApp),
      },
      {
        path: '/ar/admin/*',
        element: withSuspense(AdminApp),
      },
      {
        path: '/ar',
        element: <StoreLayout />,
        children: storefrontChildRoutes,
      },
      {
        path: '/',
        element: <StoreLayout />,
        children: storefrontChildRoutes,
      },
      {
        path: '*',
        element: <StoreLayout />,
        children: [{ path: '*', element: withSuspense(NotFoundPage) }],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
