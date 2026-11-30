import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { User } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { Seo } from '@/components/layout/Seo'
import { useMe } from '../hooks'

type AuthCardLayoutProps = {
  title: string
  subtitle?: string
  children: ReactNode
}

export function AuthCardLayout({ title, subtitle, children }: AuthCardLayoutProps) {
  return (
    <>
      <Seo title={title} noIndex />
      <section className="section">
        <div className="container">
          <div className="mx-auto max-w-md space-y-6 rounded border border-black/10 bg-white p-6 sm:p-8">
            <div className="space-y-2 text-center">
              <h1 className="h2">{title}</h1>
              {subtitle ? <p className="text-sm text-black/70">{subtitle}</p> : null}
            </div>
            {children}
          </div>
        </div>
      </section>
    </>
  )
}

type RequireAuthProps = {
  children: (user: User) => ReactNode
}

export function RequireAuth({ children }: RequireAuthProps) {
  const { localizePath } = useLocale()
  const location = useLocation()
  const { data: user, isLoading } = useMe()

  if (isLoading) {
    return (
      <section className="section">
        <div className="container container--narrow space-y-4 py-12">
          <div className="skeleton h-10 w-56" />
          <div className="skeleton h-48 w-full" />
        </div>
      </section>
    )
  }

  if (!user) {
    return (
      <Navigate
        to={localizePath('/account/login')}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <>{children(user)}</>
}
