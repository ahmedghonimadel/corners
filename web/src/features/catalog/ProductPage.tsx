import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { Variant } from '@/lib/api/types'
import { sanitizeHtml } from '@/lib/sanitize'
import { useAddToCart } from '@/features/cart/hooks'
import { useCartDrawer } from '@/components/layout/cart-drawer-store'
import { Seo } from '@/components/layout/Seo'
import { ProductCarousel } from '@/components/product/ProductCarousel'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { Price } from '@/components/ui/Price'
import { QuantitySelector } from '@/components/ui/QuantitySelector'
import { Rating } from '@/components/ui/Rating'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { useProduct } from './api'
import { ProductGallery } from './components/ProductGallery'
import { ProductReviews } from './components/ProductReviews'
import { VariantPicker } from './components/VariantPicker'

export default function ProductPage() {
  const { handle = '', c: collectionHandle } = useParams<{
    handle: string
    c?: string
  }>()
  const { t } = useTranslation('catalog')
  const { t: tCommon } = useTranslation('common')

  const { data: product, isLoading, isError, refetch } = useProduct(handle)
  const addToCart = useAddToCart()
  const { open: openCartDrawer } = useCartDrawer()

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [showStickyBar, setShowStickyBar] = useState(false)
  const primaryBuyRef = useRef<HTMLDivElement>(null)

  // Reset local selection when product handle changes
  useEffect(() => {
    setSelectedVariantId(null)
    setQuantity(1)
  }, [handle])

  // Observe primary Add to Cart button to toggle sticky mobile bar
  useEffect(() => {
    const target = primaryBuyRef.current
    if (!target || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setShowStickyBar(!entry.isIntersecting)
        }
      },
      { threshold: 0 },
    )

    observer.observe(target)
    return () => observer.disconnect()
  }, [product?.id])

  const selectedVariant: Variant | null = useMemo(() => {
    if (!product || product.variants.length === 0) return null
    if (selectedVariantId !== null) {
      const match = product.variants.find((v) => v.id === selectedVariantId)
      if (match) return match
    }
    return product.variants.find((v) => v.available) ?? product.variants[0]
  }, [product, selectedVariantId])

  const activePrice = selectedVariant?.price ?? product?.price
  const activeCompareAt =
    selectedVariant !== null
      ? selectedVariant.compare_at_price
      : product?.compare_at_price
  const isAvailable =
    selectedVariant !== null
      ? selectedVariant.available
      : (product?.available ?? false)

  const isOnSale = Boolean(
    activePrice && activeCompareAt && activeCompareAt.amount > activePrice.amount,
  )
  const discountPercent =
    isOnSale && activePrice && activeCompareAt
      ? Math.round(
          ((activeCompareAt.amount - activePrice.amount) /
            activeCompareAt.amount) *
            100,
        )
      : 0

  const sanitizedDescription = useMemo(
    () => sanitizeHtml(product?.description_html),
    [product?.description_html],
  )

  const seoDescription = useMemo(() => {
    if (!sanitizedDescription) return undefined
    const plain = sanitizedDescription.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
    return plain ? plain.slice(0, 160) : undefined
  }, [sanitizedDescription])

  const breadcrumbCollection = useMemo(() => {
    if (!product) return null
    if (collectionHandle) {
      const matched = product.collections.find((col) => col.handle === collectionHandle)
      if (matched) return matched
    }
    return product.collections[0] ?? null
  }, [product, collectionHandle])

  const handleAddToCart = () => {
    if (!product || !isAvailable || addToCart.isPending) return
    addToCart.mutate(
      {
        product_id: product.id,
        variant_id: selectedVariant?.id ?? null,
        quantity,
      },
      {
        onSuccess: () => {
          openCartDrawer()
        },
      },
    )
  }

  if (isLoading) {
    return (
      <section className="pt-6 pb-[var(--section-outer-spacing-block)] min-[700px]:pt-8">
        <div className="container">
          <div className="grid grid-cols-1 items-start gap-y-[var(--container-gutter)] gap-x-[var(--spacing-10)] min-[1000px]:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] min-[1150px]:gap-x-[var(--spacing-12)] min-[1600px]:gap-x-[var(--spacing-24)]">
            <div className="skeleton aspect-square w-full" aria-hidden="true" />
            <div className="flex flex-col gap-4">
              <div className="skeleton h-8 w-3/4" aria-hidden="true" />
              <div className="skeleton h-6 w-1/3" aria-hidden="true" />
              <div className="skeleton h-12 w-full" aria-hidden="true" />
              <div className="skeleton h-32 w-full" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (isError || !product) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty-state">
            <p className="text-base text-black/70">
              {isError ? t('errors.loadingError') : t('errors.notFound')}
            </p>
            <Button variant="secondary" onClick={() => void refetch()}>
              {t('errors.retry')}
            </Button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <Seo title={product.title} description={seoDescription} />

      <section className="pt-6 pb-[var(--section-outer-spacing-block)] min-[700px]:pt-8">
        <div className="container">
          <Breadcrumbs
            className="mb-6 min-[700px]:mb-8"
            items={[
              { label: tCommon('nav.home'), to: '/' },
              breadcrumbCollection
                ? {
                    label: breadcrumbCollection.title,
                    to: `/collections/${breadcrumbCollection.handle}`,
                  }
                : { label: t('product.collections'), to: '/collections' },
              { label: product.title },
            ]}
          />

          {/* Impact .product grid: 55/45 ratio at >=1000px with sticky .product-info */}
          <div className="grid grid-cols-1 items-start gap-y-[var(--container-gutter)] gap-x-[var(--spacing-10)] min-[1000px]:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] min-[1150px]:gap-x-[var(--spacing-12)] min-[1600px]:gap-x-[var(--spacing-24)]">
            {/* Gallery */}
            <div className="min-w-0">
              <ProductGallery
                key={product.id}
                images={product.images}
                title={product.title}
              />
            </div>

            {/* Sticky Product Info Column matching Impact .product-info */}
            <div className="min-w-0 min-[1000px]:sticky min-[1000px]:top-[calc(var(--sticky-area-height,75px)+20px)] min-[1000px]:z-[1]">
              {/* Vendor */}
              {product.vendor ? (
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-subdued min-[700px]:mb-4">
                  {product.vendor}
                </p>
              ) : null}

              {/* Title */}
              <h1 className="h2 mb-2 min-[700px]:mb-4">{product.title}</h1>

              {/* Price + Save / Sold out badge matching Impact .product-info__price & .badge--lg */}
              {activePrice ? (
                <div className="my-2 flex flex-wrap items-center gap-3 min-[700px]:my-4">
                  <Price
                    price={activePrice}
                    compareAtPrice={activeCompareAt}
                    align="start"
                    size="lg"
                    className="!gap-3 !text-[length:var(--text-lg)]"
                  />
                  {!isAvailable ? (
                    <Badge
                      variant="sold-out"
                      className="!rounded-[var(--rounded-button)] !px-3 !py-1 !text-[length:var(--text-sm)] leading-tight"
                    >
                      {t('product.soldOut')}
                    </Badge>
                  ) : isOnSale && discountPercent > 0 ? (
                    <Badge
                      variant="on-sale"
                      className="!rounded-[var(--rounded-button)] !px-3 !py-1 !text-[length:var(--text-sm)] leading-tight"
                    >
                      {t('product.savePercent', { percent: discountPercent })}
                    </Badge>
                  ) : null}
                </div>
              ) : null}

              {/* Judge.me rating summary */}
              <div className="my-2 min-[700px]:my-4">
                <a
                  href="#reviews"
                  className="inline-flex w-fit items-center gap-2 text-sm text-subdued transition-colors hover:text-black"
                >
                  <Rating
                    average={product.rating.average}
                    count={product.rating.count}
                    showCount={false}
                    size={15}
                  />
                  <span>
                    {product.rating.count > 0
                      ? t('product.reviews.basedOn', { count: product.rating.count })
                      : t('product.reviews.beFirst')}
                  </span>
                </a>
              </div>

              {/* SKU & Product type */}
              {selectedVariant?.sku || product.product_type ? (
                <div className="my-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-subdued min-[700px]:my-4">
                  {selectedVariant?.sku ? (
                    <span>
                      {t('product.sku')}:{' '}
                      <strong className="text-black">{selectedVariant.sku}</strong>
                    </span>
                  ) : null}
                  {product.product_type ? (
                    <span>
                      {t('product.productType')}:{' '}
                      <strong className="text-black">{product.product_type}</strong>
                    </span>
                  ) : null}
                </div>
              ) : null}

              {/* Variant Picker */}
              {product.variants.length > 0 ? (
                <div className="my-6">
                  <VariantPicker
                    variants={product.variants}
                    selectedVariant={selectedVariant}
                    onSelectVariant={(variant) => setSelectedVariantId(variant.id)}
                  />
                </div>
              ) : null}

              {/* Quantity & Add to Cart */}
              <div
                ref={primaryBuyRef}
                className="my-6 flex flex-col gap-3 min-[700px]:my-8"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <QuantitySelector
                    value={quantity}
                    onChange={setQuantity}
                    min={1}
                    max={99}
                    disabled={!isAvailable || addToCart.isPending}
                  />

                  <Button
                    type="button"
                    size="xl"
                    loading={addToCart.isPending}
                    disabled={!isAvailable}
                    onClick={handleAddToCart}
                    className="min-w-[200px] flex-1"
                  >
                    {!isAvailable
                      ? t('product.soldOut')
                      : addToCart.isPending
                        ? t('product.adding')
                        : t('product.addToCart')}
                  </Button>
                </div>
                {addToCart.isError ? (
                  <p className="text-xs text-[rgb(var(--error-text))]" role="alert">
                    {t('product.addToCartError')}
                  </p>
                ) : null}
              </div>

              {/* Accordions: Description, Shipping, Care */}
              <Accordion className="mt-6">
                {sanitizedDescription ? (
                  <AccordionItem title={t('product.description')} defaultOpen>
                    <div
                      className="prose text-sm leading-relaxed text-black/80"
                      dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
                    />
                  </AccordionItem>
                ) : null}

                <AccordionItem title={t('product.shippingAndDelivery')}>
                  <p className="text-sm leading-relaxed text-black/80">
                    {t('product.shippingDetails')}
                  </p>
                </AccordionItem>

                <AccordionItem title={t('product.careAndReturns')}>
                  <p className="text-sm leading-relaxed text-black/80">
                    {t('product.careDetails')}
                  </p>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      {/* Related products */}
      {product.related && product.related.length > 0 ? (
        <section className="section border-t border-black/10">
          <div className="container">
            <div className="section-stack">
              <h2 className="h3 text-center">{t('product.relatedProducts')}</h2>
              <ProductCarousel products={product.related} />
            </div>
          </div>
        </section>
      ) : null}

      {/* Reviews */}
      <ProductReviews
        key={product.handle}
        handle={product.handle}
        rating={product.rating}
      />

      {/* Sticky mobile Add to Cart bar */}
      {showStickyBar && activePrice ? (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white px-4 py-3 shadow-[var(--shadow-md)] min-[1000px]:hidden"
          role="region"
          aria-label={product.title}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ResponsiveImage
                src={product.images[0]?.url}
                alt={product.images[0]?.alt ?? product.title}
                className="h-12 w-12 shrink-0 rounded-[var(--rounded-xs)] object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-black">{product.title}</p>
                <Price
                  price={activePrice}
                  compareAtPrice={activeCompareAt}
                  align="start"
                  size="sm"
                />
              </div>
            </div>

            <Button
              type="button"
              size="md"
              loading={addToCart.isPending}
              disabled={!isAvailable}
              onClick={handleAddToCart}
              className="shrink-0"
            >
              {!isAvailable
                ? t('product.soldOut')
                : addToCart.isPending
                  ? t('product.adding')
                  : t('product.addToCart')}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  )
}
