import { useCallback, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { sanitizeHtml } from '@/lib/sanitize'
import { Seo } from '@/components/layout/Seo'
import { ProductGrid } from '@/components/product/ProductGrid'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Icon } from '@/components/ui/Icon'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import {
  COLLECTION_SORT_OPTIONS,
  useCollection,
  type AvailabilityFilter,
  type CollectionSortOption,
} from './api'
import { CollectionFilters, type FilterDraft } from './components/CollectionFilters'

type GridColumns = 2 | 3 | 4

const GRID_COLUMN_CLASSES: Record<GridColumns, string> = {
  2: '!grid-cols-2',
  3: '!grid-cols-2 md:!grid-cols-3',
  4: '!grid-cols-2 md:!grid-cols-3 lg:!grid-cols-4',
}

function parseSortParam(value: string | null): CollectionSortOption {
  if (value && (COLLECTION_SORT_OPTIONS as readonly string[]).includes(value)) {
    return value as CollectionSortOption
  }
  return 'manual'
}

function parseAvailabilityParam(value: string | null): AvailabilityFilter {
  if (value === 'in' || value === 'out') return value
  return ''
}

function parsePriceParam(value: string | null): number | null {
  if (!value) return null
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) return null
  return num
}

function parsePageParam(value: string | null): number {
  if (!value) return 1
  const num = Number.parseInt(value, 10)
  return Number.isFinite(num) && num >= 1 ? num : 1
}

function ColumnIcon({ columns }: { columns: GridColumns }) {
  const cols = Array.from({ length: columns }, (_, i) => i)
  return (
    <span className="inline-flex items-center gap-[2px]" aria-hidden="true">
      {cols.map((col) => (
        <span key={col} className="block h-3.5 w-[3px] rounded-[1px] bg-current" />
      ))}
    </span>
  )
}

export default function CollectionPage() {
  const { handle = '' } = useParams<{ handle: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)
  const [columns, setColumns] = useState<GridColumns>(4)

  const sort = parseSortParam(searchParams.get('sort'))
  const availability = parseAvailabilityParam(searchParams.get('availability'))
  const priceMinRaw = searchParams.get('price_min') ?? ''
  const priceMaxRaw = searchParams.get('price_max') ?? ''
  const priceMin = parsePriceParam(priceMinRaw)
  const priceMax = parsePriceParam(priceMaxRaw)
  const page = parsePageParam(searchParams.get('page'))

  const { data: collection, isLoading, isFetching, isError, refetch } = useCollection(
    handle,
    {
      sort,
      page,
      availability,
      priceMin,
      priceMax,
    },
  )

  const updateParams = useCallback(
    (updates: {
      sort?: CollectionSortOption
      availability?: AvailabilityFilter
      priceMin?: string
      priceMax?: string
      page?: number
    }) => {
      const next = new URLSearchParams(searchParams)

      if (updates.sort !== undefined) {
        if (updates.sort === 'manual') next.delete('sort')
        else next.set('sort', updates.sort)
      }

      if (updates.availability !== undefined) {
        if (!updates.availability) next.delete('availability')
        else next.set('availability', updates.availability)
      }

      if (updates.priceMin !== undefined) {
        const parsed = parsePriceParam(updates.priceMin)
        if (parsed === null) next.delete('price_min')
        else next.set('price_min', String(parsed))
      }

      if (updates.priceMax !== undefined) {
        const parsed = parsePriceParam(updates.priceMax)
        if (parsed === null) next.delete('price_max')
        else next.set('price_max', String(parsed))
      }

      if (updates.page !== undefined) {
        if (updates.page <= 1) next.delete('page')
        else next.set('page', String(updates.page))
      }

      setSearchParams(next)
    },
    [searchParams, setSearchParams],
  )

  const handleSortChange = (nextSort: CollectionSortOption) => {
    updateParams({ sort: nextSort, page: 1 })
  }

  const handleApplyFilters = (draft: FilterDraft) => {
    updateParams({
      availability: draft.availability,
      priceMin: draft.priceMin,
      priceMax: draft.priceMax,
      page: 1,
    })
    setFilterDrawerOpen(false)
  }

  const handleResetFilters = () => {
    updateParams({
      availability: '',
      priceMin: '',
      priceMax: '',
      page: 1,
    })
    setFilterDrawerOpen(false)
  }

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage })
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const sortOptions = useMemo(
    () =>
      COLLECTION_SORT_OPTIONS.map((value) => ({
        value,
        label: t(`collection.sortOptions.${value}`),
      })),
    [t],
  )

  const activeFilterCount =
    (availability ? 1 : 0) + (priceMin !== null || priceMax !== null ? 1 : 0)

  const products = collection?.products.data ?? []
  const meta = collection?.products.meta ?? {
    current_page: page,
    last_page: 1,
    per_page: 24,
    total: 0,
  }

  const sanitizedDescription = useMemo(
    () => sanitizeHtml(collection?.description_html),
    [collection?.description_html],
  )

  const seoDescription = useMemo(() => {
    if (!sanitizedDescription) return t('collections.seoDescription')
    const plain = sanitizedDescription.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
    return plain ? plain.slice(0, 160) : t('collections.seoDescription')
  }, [sanitizedDescription, t])

  return (
    <>
      <Seo
        title={collection?.title ?? t('collections.seoTitle')}
        description={seoDescription}
      />

      <Drawer
        id="collection-filter-drawer"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        side="start"
        size="sm"
        title={t('collection.filters')}
      >
        <CollectionFilters
          availability={availability}
          priceMin={priceMin !== null ? String(priceMin) : ''}
          priceMax={priceMax !== null ? String(priceMax) : ''}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
        />
      </Drawer>

      {/* Banner section */}
      <section className="collection-header border-b border-black/10 py-8 md:py-12">
        <div className="container">
          <div className="flex flex-col items-center gap-4 text-center">
            <Breadcrumbs
              items={[
                { label: tCommon('nav.home'), to: '/' },
                { label: t('product.collections'), to: '/collections' },
                { label: collection?.title ?? handle },
              ]}
            />

            {isLoading ? (
              <div className="skeleton h-10 w-64" aria-hidden="true" />
            ) : (
              <h1 className="h2">{collection?.title ?? handle}</h1>
            )}

            {sanitizedDescription ? (
              <div
                className="prose max-w-2xl text-sm text-black/75"
                dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
              />
            ) : null}
          </div>
        </div>
      </section>

      {/* Toolbar & Product Grid */}
      <section className="section">
        <div className="container">
          <div className="flex flex-col gap-8">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-4">
              <div className="flex items-center gap-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFilterDrawerOpen(true)}
                  aria-expanded={filterDrawerOpen}
                  aria-controls="collection-filter-drawer"
                >
                  <Icon name="filter" size={16} />
                  <span>{t('collection.filters')}</span>
                  {activeFilterCount > 0 ? (
                    <span className="count-bubble ms-1">{activeFilterCount}</span>
                  ) : null}
                </Button>

                {!isLoading && collection ? (
                  <p className="text-sm text-black/65">
                    {t('collection.productsCount', { count: meta.total })}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                {/* Grid column toggle */}
                <div
                  role="group"
                  aria-label={t('collection.gridColumns')}
                  className="hidden sm:inline-flex items-center rounded-[var(--rounded-button)] border border-black/15 p-0.5"
                >
                  {([2, 3, 4] as const).map((colCount) => {
                    const isActive = columns === colCount
                    return (
                      <button
                        key={colCount}
                        type="button"
                        aria-label={t(`collection.columns${colCount}`)}
                        aria-pressed={isActive}
                        onClick={() => setColumns(colCount)}
                        className={cn(
                          'inline-flex h-8 w-9 items-center justify-center rounded-[var(--rounded-input)] transition-colors',
                          isActive
                            ? 'bg-black text-white'
                            : 'text-black/55 hover:text-black',
                        )}
                      >
                        <ColumnIcon columns={colCount} />
                      </button>
                    )
                  })}
                </div>

                {/* Sort select */}
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="collection-sort-select"
                    className="text-sm font-semibold text-black whitespace-nowrap"
                  >
                    {t('collection.sortBy')}
                  </label>
                  <Select
                    id="collection-sort-select"
                    aria-label={t('collection.sortBy')}
                    value={sort}
                    onChange={(e) =>
                      handleSortChange(parseSortParam(e.target.value))
                    }
                    options={sortOptions}
                    className="!h-10 min-w-[190px] text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Active filter chips */}
            {activeFilterCount > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-black/60">
                  {t('collection.activeFilters')}:
                </span>

                {availability ? (
                  <button
                    type="button"
                    onClick={() => updateParams({ availability: '', page: 1 })}
                    aria-label={`${t('collection.removeFilter')}: ${
                      availability === 'in'
                        ? t('collection.inStockOnly')
                        : t('collection.outOfStock')
                    }`}
                    className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-black/5 px-3 py-1 text-xs font-semibold text-black hover:border-black"
                  >
                    <span>
                      {availability === 'in'
                        ? t('collection.inStockOnly')
                        : t('collection.outOfStock')}
                    </span>
                    <Icon name="delete" size={8} />
                  </button>
                ) : null}

                {priceMin !== null || priceMax !== null ? (
                  <button
                    type="button"
                    onClick={() => updateParams({ priceMin: '', priceMax: '', page: 1 })}
                    aria-label={`${t('collection.removeFilter')}: ${t('collection.price')}`}
                    className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-black/5 px-3 py-1 text-xs font-semibold text-black hover:border-black"
                  >
                    <span>
                      {priceMin !== null && priceMax !== null
                        ? t('collection.priceRangeValue', {
                            from: priceMin,
                            to: priceMax,
                          })
                        : priceMin !== null
                          ? t('collection.priceFromValue', { from: priceMin })
                          : t('collection.priceToValue', { to: priceMax })}
                    </span>
                    <Icon name="delete" size={8} />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-black/70 underline underline-offset-4 hover:text-black"
                >
                  {t('collection.clearAll')}
                </button>
              </div>
            ) : null}

            {/* Results */}
            {isLoading ? (
              <div className={cn('product-list', GRID_COLUMN_CLASSES[columns])}>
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
            ) : products.length === 0 ? (
              <div className="empty-state">
                <h2 className="h4">{t('collection.emptyTitle')}</h2>
                <p className="max-w-md text-sm text-black/65">
                  {t('collection.emptyDescription')}
                </p>
                {activeFilterCount > 0 ? (
                  <Button variant="secondary" onClick={handleResetFilters}>
                    {t('collection.resetFilters')}
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className={cn('transition-opacity', isFetching && 'opacity-70')}>
                <ProductGrid
                  products={products}
                  className={GRID_COLUMN_CLASSES[columns]}
                />
              </div>
            )}

            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </section>
    </>
  )
}
