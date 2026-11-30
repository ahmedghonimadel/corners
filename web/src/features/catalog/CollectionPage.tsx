import { useCallback, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { sanitizeHtml } from '@/lib/sanitize'
import { Seo } from '@/components/layout/Seo'
import { ProductGrid } from '@/components/product/ProductGrid'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Icon } from '@/components/ui/Icon'
import { Pagination } from '@/components/ui/Pagination'
import {
  COLLECTION_SORT_OPTIONS,
  useCollection,
  type AvailabilityFilter,
  type CollectionSortOption,
} from './api'
import {
  CollectionFilters,
  CollectionSidebarFilters,
  type FilterDraft,
} from './components/CollectionFilters'

const COLLECTION_GRID_CLASSES =
  '!grid-cols-2 !gap-x-2 !gap-y-[var(--product-list-row-gap)] min-[700px]:!gap-x-[var(--product-list-column-gap)] min-[1200px]:!grid-cols-3'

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

function parseProductTypesParam(rawValues: string[]): string[] {
  const items: string[] = []
  for (const raw of rawValues) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim()
      if (trimmed) items.push(trimmed)
    }
  }
  return Array.from(new Set(items))
}

export default function CollectionPage() {
  const { handle = '' } = useParams<{ handle: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useTranslation('catalog')

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)

  const sort = parseSortParam(searchParams.get('sort'))
  const availability = parseAvailabilityParam(searchParams.get('availability'))
  const priceMinRaw = searchParams.get('price_min') ?? ''
  const priceMaxRaw = searchParams.get('price_max') ?? ''
  const priceMin = parsePriceParam(priceMinRaw)
  const priceMax = parsePriceParam(priceMaxRaw)
  const productTypesParamKey = searchParams.getAll('product_type').join(',')
  const productTypes = useMemo(
    () => (productTypesParamKey ? parseProductTypesParam([productTypesParamKey]) : []),
    [productTypesParamKey],
  )
  const page = parsePageParam(searchParams.get('page'))

  const { data: collection, isLoading, isFetching, isError, refetch } = useCollection(
    handle,
    {
      sort,
      page,
      availability,
      priceMin,
      priceMax,
      productTypes,
    },
  )

  const updateParams = useCallback(
    (updates: {
      sort?: CollectionSortOption
      availability?: AvailabilityFilter
      priceMin?: string
      priceMax?: string
      productTypes?: string[]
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

      if (updates.productTypes !== undefined) {
        next.delete('product_type')
        const cleaned = Array.from(
          new Set(updates.productTypes.map((item) => item.trim()).filter(Boolean)),
        )
        if (cleaned.length > 0) {
          next.set('product_type', cleaned.join(','))
        }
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
      sort: draft.sort,
      availability: draft.availability,
      priceMin: draft.priceMin,
      priceMax: draft.priceMax,
      productTypes: draft.productTypes,
      page: 1,
    })
    setFilterDrawerOpen(false)
  }

  const handleResetFilters = () => {
    updateParams({
      availability: '',
      priceMin: '',
      priceMax: '',
      productTypes: [],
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
    (availability ? 1 : 0) +
    (priceMin !== null || priceMax !== null ? 1 : 0) +
    productTypes.length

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

  const activeFilterChips = activeFilterCount > 0 && (
    <div className="flex flex-wrap items-center gap-2">
      {availability ? (
        <button
          type="button"
          onClick={() => updateParams({ availability: '', page: 1 })}
          aria-label={`${t('collection.removeFilter')}: ${
            availability === 'in'
              ? t('collection.inStockOnly')
              : t('collection.outOfStock')
          }`}
          className="inline-flex shrink-0 items-center gap-3 rounded-[var(--rounded-button)] bg-black/10 px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-black/15 min-[700px]:gap-4 min-[700px]:px-5 min-[700px]:py-2.5"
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
          className="inline-flex shrink-0 items-center gap-3 rounded-[var(--rounded-button)] bg-black/10 px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-black/15 min-[700px]:gap-4 min-[700px]:px-5 min-[700px]:py-2.5"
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

      {productTypes.map((typeValue) => (
        <button
          key={typeValue}
          type="button"
          onClick={() =>
            updateParams({
              productTypes: productTypes.filter((item) => item !== typeValue),
              page: 1,
            })
          }
          aria-label={`${t('collection.removeFilter')}: ${typeValue}`}
          className="inline-flex shrink-0 items-center gap-3 rounded-[var(--rounded-button)] bg-black/10 px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-black/15 min-[700px]:gap-4 min-[700px]:px-5 min-[700px]:py-2.5"
        >
          <span>{typeValue}</span>
          <Icon name="delete" size={8} />
        </button>
      ))}

      <button
        type="button"
        onClick={handleResetFilters}
        className="ms-2 text-xs font-semibold text-black/70 underline underline-offset-4 hover:text-black min-[1000px]:ms-4"
      >
        {t('collection.clearAll')}
      </button>
    </div>
  )

  return (
    <>
      <Seo
        title={collection?.title ?? t('collections.seoTitle')}
        description={seoDescription}
      />

      {/* Mobile filter & sort drawer */}
      <Drawer
        id="collection-filter-drawer"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        side="start"
        size="sm"
        title={t('collection.filters')}
        bodyClassName="py-0"
      >
        <CollectionFilters
          collectionHandle={handle}
          collection={collection}
          sort={sort}
          availability={availability}
          priceMin={priceMin !== null ? String(priceMin) : ''}
          priceMax={priceMax !== null ? String(priceMax) : ''}
          productTypes={productTypes}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
        />
      </Drawer>

      {/* Collection Banner / Title Block matching Impact collection-header */}
      <section className="shopify-section shopify-section--collection-banner">
        <div className="my-8 text-center min-[700px]:my-16">
          <div className="container">
            <div className="flex flex-col items-center gap-4 text-center sm:gap-6">
              {isLoading ? (
                <div className="skeleton h-8 w-56" aria-hidden="true" />
              ) : (
                <h1 className="h3">{collection?.title ?? handle}</h1>
              )}

              {sanitizedDescription ? (
                <div
                  className="prose max-w-2xl text-sm text-subdued"
                  dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Main Collection: Desktop sidebar + top bar + 3-col grid, Mobile drawer + 2-col grid */}
      <section className="shopify-section shopify-section--main-collection">
        <div className="container">
          <div className="mt-8 mb-[var(--section-outer-spacing-block)] grid grid-cols-[minmax(0,1fr)] gap-8 min-[700px]:mt-12 min-[1000px]:grid-cols-[250px_minmax(0,1fr)] min-[1000px]:gap-x-12 min-[1400px]:grid-cols-[300px_minmax(0,1fr)]">
            {/* Desktop Top Bar (Filters label over sidebar, active chips + Sort by over grid) */}
            <div className="hidden min-[1000px]:col-span-full min-[1000px]:grid min-[1000px]:grid-cols-[inherit] min-[1000px]:items-center min-[1000px]:gap-x-[inherit]">
              <div className="flex items-center gap-2.5 text-sm text-black">
                <Icon name="filter" size={18} className="text-black/70" />
                <span>{t('collection.filters')}</span>
              </div>

              <div className="flex items-start gap-4">
                {activeFilterChips}

                <div className="ms-auto flex shrink-0 items-center gap-1.5">
                  <label
                    htmlFor="collection-sort-select"
                    className="bold cursor-pointer whitespace-nowrap text-black"
                  >
                    {t('collection.sortBy')}:
                  </label>
                  <div className="group relative inline-flex items-center">
                    <select
                      id="collection-sort-select"
                      aria-label={t('collection.sortBy')}
                      value={sort}
                      onChange={(e) =>
                        handleSortChange(parseSortParam(e.target.value))
                      }
                      className="cursor-pointer appearance-none bg-transparent py-1 pe-8 text-sm text-black focus:outline-none focus-visible:underline"
                    >
                      {sortOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <span
                      className="circle-chevron pointer-events-none absolute end-0"
                      aria-hidden="true"
                    >
                      <Icon name="chevron-bottom" size={8} />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Left (Start) Filter Sidebar */}
            <aside
              aria-label={t('collection.filters')}
              className="hidden min-[1000px]:block"
            >
              <div className="sticky top-[calc(var(--sticky-area-height,75px)+20px)]">
                <CollectionSidebarFilters
                  collectionHandle={handle}
                  collection={collection}
                  availability={availability}
                  priceMin={priceMin !== null ? String(priceMin) : ''}
                  priceMax={priceMax !== null ? String(priceMax) : ''}
                  productTypes={productTypes}
                  onChange={(updates) =>
                    updateParams({
                      ...updates,
                      page: 1,
                    })
                  }
                />
              </div>
            </aside>

            {/* Product Results */}
            <div className="min-w-0">
              <div className="flex flex-col gap-6">
                {/* Mobile product count & active filter chips (< 1000px) */}
                {!isLoading && collection ? (
                  <p className="text-center text-sm text-subdued min-[1000px]:hidden">
                    {t('collection.productsCount', { count: meta.total })}
                  </p>
                ) : null}

                {activeFilterCount > 0 ? (
                  <div className="min-[1000px]:hidden">{activeFilterChips}</div>
                ) : null}

                {isLoading ? (
                  <div className={cn('product-list', COLLECTION_GRID_CLASSES)}>
                    {Array.from({ length: 9 }, (_, idx) => (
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
                  <div
                    className={cn(
                      'transition-opacity duration-100',
                      isFetching && 'opacity-40',
                    )}
                  >
                    <ProductGrid
                      products={products}
                      className={COLLECTION_GRID_CLASSES}
                    />
                  </div>
                )}

                <div className="mt-4 flex justify-center">
                  <Pagination
                    currentPage={meta.current_page}
                    lastPage={meta.last_page}
                    onPageChange={handlePageChange}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Floating Filter & Sort Button (< 1000px) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center min-[1000px]:hidden">
        <Button
          type="button"
          variant="secondary"
          size="xl"
          onClick={() => setFilterDrawerOpen(true)}
          aria-expanded={filterDrawerOpen}
          aria-controls="collection-filter-drawer"
          className="pointer-events-auto shadow-[var(--shadow-md)]"
        >
          <Icon name="filter" size={18} />
          <span>{t('collection.filterAndSort')}</span>
          {activeFilterCount > 0 ? (
            <span className="count-bubble ms-1 bg-white text-black">
              {activeFilterCount}
            </span>
          ) : null}
        </Button>
      </div>
    </>
  )
}
