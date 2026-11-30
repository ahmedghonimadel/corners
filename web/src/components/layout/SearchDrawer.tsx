import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { useSearchSuggest } from '@/lib/queries/storefront'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Price } from '@/components/ui/Price'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'

export type SearchDrawerProps = {
  open: boolean
  onClose: () => void
}

export function SearchDrawer({ open, onClose }: SearchDrawerProps) {
  const { t } = useTranslation('common')
  const { localizePath } = useLocale()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const handleClose = () => {
    setQuery('')
    setDebouncedQuery('')
    onClose()
  }

  const { data, isFetching } = useSearchSuggest(debouncedQuery)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    handleClose()
    navigate(localizePath(`/search?q=${encodeURIComponent(trimmed)}`))
  }

  const hasResults = Boolean(
    data &&
      (data.products.length > 0 ||
        data.collections.length > 0 ||
        data.pages.length > 0),
  )

  return (
    <Drawer
      id="search-drawer"
      open={open}
      onClose={handleClose}
      side="end"
      size="lg"
      title={t('search.label')}
    >
      <div className="flex flex-col gap-6">
        <form onSubmit={handleSubmit} role="search" className="flex flex-col gap-4">
          <div className="search-input">
            <input
              type="search"
              name="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search.placeholder')}
              aria-label={t('search.label')}
              autoComplete="off"
              autoFocus
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-sm text-subdued hover:text-black"
              >
                {t('search.clear')}
              </button>
            ) : null}
          </div>
        </form>

        {debouncedQuery.length >= 2 ? (
          isFetching ? (
            <div className="flex flex-col gap-4" aria-label={t('search.searching')}>
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <span className="skeleton h-16 w-16 shrink-0" />
                  <div className="flex flex-1 flex-col gap-2">
                    <span className="skeleton h-3 w-3/4" />
                    <span className="skeleton h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : hasResults && data ? (
            <div className="flex flex-col gap-6">
              {data.products.length > 0 ? (
                <section className="flex flex-col gap-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('search.products')}
                  </h3>
                  <ul className="flex flex-col gap-3" role="list">
                    {data.products.map((product) => (
                      <li key={product.id}>
                        <LocalizedLink
                          to={`/products/${product.handle}`}
                          onClick={handleClose}
                          className="flex items-center gap-4 rounded p-1 transition-colors hover:bg-black/5"
                        >
                          <ResponsiveImage
                            src={product.images[0]?.url}
                            alt={product.images[0]?.alt ?? product.title}
                            className="h-16 w-16 shrink-0 object-cover"
                          />
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="truncate text-sm font-bold text-black">
                              {product.title}
                            </span>
                            <Price
                              price={product.price}
                              compareAtPrice={product.compare_at_price}
                              align="start"
                            />
                          </div>
                        </LocalizedLink>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {data.collections.length > 0 ? (
                <section className="flex flex-col gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('search.collections')}
                  </h3>
                  <ul className="flex flex-wrap gap-2" role="list">
                    {data.collections.map((collection) => (
                      <li key={collection.id}>
                        <LocalizedLink
                          to={`/collections/${collection.handle}`}
                          onClick={handleClose}
                          className="inline-block rounded-full border border-black/15 px-3 py-1 text-xs font-semibold hover:border-black"
                        >
                          {collection.title}
                        </LocalizedLink>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {data.pages.length > 0 ? (
                <section className="flex flex-col gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('search.pages')}
                  </h3>
                  <ul className="flex flex-col gap-1.5" role="list">
                    {data.pages.map((page) => (
                      <li key={page.handle}>
                        <LocalizedLink
                          to={`/pages/${page.handle}`}
                          onClick={handleClose}
                          className="text-sm text-black/80 hover:text-black hover:underline"
                        >
                          {page.title}
                        </LocalizedLink>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <Button asChild variant="secondary" className="w-full">
                <LocalizedLink
                  to={`/search?q=${encodeURIComponent(debouncedQuery)}`}
                  onClick={handleClose}
                >
                  {t('search.viewAll')}
                </LocalizedLink>
              </Button>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-black/65">
              {t('search.noResults')}
            </p>
          )
        ) : null}
      </div>
    </Drawer>
  )
}
