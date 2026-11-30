import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { LocalizedLink } from '@/lib/locale'
import { Seo } from '@/components/layout/Seo'
import { ProductGrid } from '@/components/product/ProductGrid'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Pagination } from '@/components/ui/Pagination'
import { useSearch } from './api'

function parsePageParam(value: string | null): number {
  if (!value) return 1
  const num = Number.parseInt(value, 10)
  return Number.isFinite(num) && num >= 1 ? num : 1
}

export default function SearchPage() {
  const { t } = useTranslation('catalog')
  const [searchParams, setSearchParams] = useSearchParams()

  const activeQuery = (searchParams.get('q') ?? '').trim()
  const page = parsePageParam(searchParams.get('page'))
  const [inputValue, setInputValue] = useState(activeQuery)

  useEffect(() => {
    setInputValue(activeQuery)
  }, [activeQuery])

  const { data, isLoading, isFetching, isError, refetch } = useSearch(
    activeQuery,
    page,
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = inputValue.trim()
    const next = new URLSearchParams()
    if (trimmed) {
      next.set('q', trimmed)
    }
    setSearchParams(next)
  }

  const handleClear = () => {
    setInputValue('')
    setSearchParams(new URLSearchParams())
  }

  const handlePageChange = (nextPage: number) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage <= 1) {
      next.delete('page')
    } else {
      next.set('page', String(nextPage))
    }
    setSearchParams(next)
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const products = data?.products.data ?? []
  const meta = data?.products.meta ?? {
    current_page: page,
    last_page: 1,
    per_page: 24,
    total: 0,
  }
  const collections = data?.collections ?? []
  const pages = data?.pages ?? []

  const totalResultsCount = meta.total + collections.length + pages.length
  const hasAnyResults =
    products.length > 0 || collections.length > 0 || pages.length > 0

  return (
    <>
      <Seo
        title={
          activeQuery
            ? t('search.seoTitleWithQuery', { query: activeQuery })
            : t('search.seoTitle')
        }
        noIndex
      />

      <section className="section">
        <div className="container">
          <div className="section-stack">
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 text-center">
              <h1 className="h1">{t('search.title')}</h1>

              <form onSubmit={handleSubmit} role="search" className="w-full">
                <div className="search-input">
                  <Icon name="search" size={20} className="shrink-0 text-black/60" />
                  <input
                    type="search"
                    name="q"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={t('search.placeholder')}
                    aria-label={t('search.title')}
                    autoComplete="off"
                  />
                  {inputValue ? (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="text-xs font-semibold text-black/60 hover:text-black"
                    >
                      {t('search.clear')}
                    </button>
                  ) : null}
                  <Button type="submit" size="sm" variant="secondary">
                    {t('search.submit')}
                  </Button>
                </div>
              </form>

              {activeQuery && !isLoading && !isError ? (
                <p className="text-sm text-black/65">
                  {t('search.resultsCount', {
                    count: totalResultsCount,
                    query: activeQuery,
                  })}
                </p>
              ) : null}
            </div>

            {!activeQuery ? (
              <div className="empty-state">
                <h2 className="h4">{t('search.promptTitle')}</h2>
                <p className="max-w-md text-sm text-black/65">
                  {t('search.promptDescription')}
                </p>
              </div>
            ) : isLoading ? (
              <div className="product-list">
                {Array.from({ length: 8 }, (_, idx) => (
                  <div key={idx} className="flex flex-col gap-3">
                    <div className="skeleton aspect-square w-full" aria-hidden="true" />
                    <div className="skeleton mx-auto h-4 w-3/4" aria-hidden="true" />
                    <div className="skeleton mx-auto h-4 w-1/3" aria-hidden="true" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="empty-state">
                <p className="text-base text-black/70">{t('errors.loadingError')}</p>
                <Button variant="secondary" onClick={() => void refetch()}>
                  {t('errors.retry')}
                </Button>
              </div>
            ) : !hasAnyResults ? (
              <div className="empty-state">
                <h2 className="h4">{t('search.emptyTitle')}</h2>
                <p className="max-w-md text-sm text-black/65">
                  {t('search.emptyDescription')}
                </p>
              </div>
            ) : (
              <div
                className={cn(
                  'flex flex-col gap-12 transition-opacity',
                  isFetching && 'opacity-70',
                )}
              >
                {/* Matching Collections & Pages */}
                {(collections.length > 0 || pages.length > 0) ? (
                  <div className="grid grid-cols-1 gap-8 border-b border-black/10 pb-8 md:grid-cols-2">
                    {collections.length > 0 ? (
                      <section className="flex flex-col gap-3">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                          {t('search.collectionsHeading')}
                        </h2>
                        <ul className="flex flex-wrap gap-2.5" role="list">
                          {collections.map((collection) => (
                            <li key={collection.id}>
                              <LocalizedLink
                                to={`/collections/${collection.handle}`}
                                className="inline-flex items-center gap-2 rounded-full border border-black/15 px-4 py-1.5 text-sm font-semibold text-black transition-colors hover:border-black hover:bg-black hover:text-white"
                              >
                                <span>{collection.title}</span>
                              </LocalizedLink>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}

                    {pages.length > 0 ? (
                      <section className="flex flex-col gap-3">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                          {t('search.pagesHeading')}
                        </h2>
                        <ul className="flex flex-col gap-2" role="list">
                          {pages.map((pageItem) => (
                            <li key={pageItem.handle}>
                              <LocalizedLink
                                to={`/pages/${pageItem.handle}`}
                                className="inline-flex items-center gap-2 text-sm font-semibold text-black/85 hover:text-black hover:underline"
                              >
                                <span>{pageItem.title}</span>
                                <Icon name="chevron-right-small" size={6} flipRtl />
                              </LocalizedLink>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}
                  </div>
                ) : null}

                {/* Matching Products */}
                {products.length > 0 || meta.last_page > 1 ? (
                  <section className="flex flex-col gap-6">
                    {products.length > 0 ? (
                      <>
                        <h2 className="h4">{t('search.productsHeading')}</h2>
                        <ProductGrid products={products} />
                      </>
                    ) : null}
                    <Pagination
                      currentPage={meta.current_page}
                      lastPage={meta.last_page}
                      onPageChange={handlePageChange}
                    />
                  </section>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
