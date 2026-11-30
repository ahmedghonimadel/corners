import type { ProductCard as ProductCardType } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { ProductCard } from './ProductCard'

export type ProductGridProps = {
  products: ProductCardType[]
  emptyMessage?: string
  className?: string
}

export function ProductGrid({
  products,
  emptyMessage,
  className,
}: ProductGridProps) {
  if (products.length === 0) {
    return emptyMessage ? (
      <div className="empty-state">
        <p className="text-base text-black/65">{emptyMessage}</p>
      </div>
    ) : null
  }

  return (
    <div className={cn('product-list', className)}>
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 4} />
      ))}
    </div>
  )
}
