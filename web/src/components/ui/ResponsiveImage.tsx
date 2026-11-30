import type { ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type ResponsiveImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: string | null
  fallbackSrc?: string
  priority?: boolean
}

const FALLBACK_IMAGE = '/cdn/shop/files/black_logo.png'

export function ResponsiveImage({
  src,
  alt = '',
  fallbackSrc = FALLBACK_IMAGE,
  priority = false,
  className,
  loading,
  decoding = 'async',
  ...props
}: ResponsiveImageProps) {
  const resolvedSrc = src || fallbackSrc

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      decoding={decoding}
      fetchPriority={priority ? 'high' : undefined}
      className={cn('block max-w-full', className)}
      {...props}
    />
  )
}
