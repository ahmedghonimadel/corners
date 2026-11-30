import type { SVGProps } from 'react'
import { cn } from '@/lib/cn'

export type IconName =
  | 'hamburger'
  | 'search'
  | 'account'
  | 'cart'
  | 'quick-buy-cart'
  | 'close'
  | 'delete'
  | 'chevron-bottom'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-right-small'
  | 'chevron-left-small'
  | 'facebook'
  | 'instagram'
  | 'pinterest'
  | 'tiktok'
  | 'whatsapp'
  | 'picto-box'
  | 'picto-customer-support'
  | 'picto-love'
  | 'picto-lock'
  | 'star'
  | 'plus'
  | 'minus'
  | 'check'
  | 'filter'

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'name'> & {
  name: IconName
  size?: number
  flipRtl?: boolean
}

export function Icon({
  name,
  size,
  flipRtl = false,
  className,
  ...props
}: IconProps) {
  const rtlClass = flipRtl ? 'reverse-icon' : undefined

  switch (name) {
    case 'hamburger':
      return (
        <svg
          role="presentation"
          strokeWidth={1.5}
          focusable="false"
          width={size ?? 22}
          height={size ?? 22}
          viewBox="0 0 22 22"
          fill="none"
          className={cn('icon icon-hamburger', className)}
          {...props}
        >
          <path d="M1 5h20M1 11h20M1 17h20" stroke="currentColor" strokeLinecap="round" />
        </svg>
      )
    case 'search':
      return (
        <svg
          role="presentation"
          strokeWidth={1.5}
          focusable="false"
          width={size ?? 22}
          height={size ?? 22}
          viewBox="0 0 22 22"
          fill="none"
          className={cn('icon icon-search', className)}
          {...props}
        >
          <circle cx="11" cy="10" r="7" fill="none" stroke="currentColor" />
          <path
            d="m16 15 3 3"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'account':
      return (
        <svg
          role="presentation"
          strokeWidth={1.5}
          focusable="false"
          width={size ?? 22}
          height={size ?? 22}
          viewBox="0 0 22 22"
          fill="none"
          className={cn('icon icon-account', className)}
          {...props}
        >
          <circle cx="11" cy="7" r="4" fill="none" stroke="currentColor" />
          <path
            d="M3.5 19c1.421-2.974 4.247-5 7.5-5s6.079 2.026 7.5 5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'cart':
      return (
        <svg
          role="presentation"
          strokeWidth={1.5}
          focusable="false"
          width={size ?? 22}
          height={size ?? 22}
          viewBox="0 0 22 22"
          fill="none"
          className={cn('icon icon-cart', className)}
          {...props}
        >
          <path
            d="M14.666 7.333a3.666 3.666 0 1 1-7.333 0M3.33 6.785l-.642 7.7c-.137 1.654-.206 2.48.073 3.119a2.75 2.75 0 0 0 1.21 1.314c.612.332 1.442.332 3.102.332h7.853c1.66 0 2.49 0 3.103-.332a2.75 2.75 0 0 0 1.21-1.314c.279-.638.21-1.465.072-3.12l-.642-7.7c-.118-1.423-.178-2.134-.493-2.673A2.75 2.75 0 0 0 16.99 3.02c-.563-.269-1.277-.269-2.705-.269h-6.57c-1.428 0-2.142 0-2.705.27A2.75 2.75 0 0 0 3.823 4.11c-.315.539-.374 1.25-.493 2.674Z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'quick-buy-cart':
      return (
        <svg
          role="presentation"
          fill="none"
          strokeWidth={1.5}
          focusable="false"
          width={size ?? 15}
          height={size ?? 14}
          viewBox="0 0 15 14"
          className={cn('icon icon-quick-buy-cart', className)}
          {...props}
        >
          <path
            d="M9.752 4.36a2.61 2.61 0 1 1-5.218 0m-2.85-.39-.456 5.48c-.098 1.177-.147 1.765.052 2.22.175.398.478.727.86.935.437.236 1.027.236 2.209.236h5.588c1.181 0 1.772 0 2.208-.236.383-.208.686-.537.86-.936.2-.454.15-1.042.052-2.22l-.456-5.48c-.085-1.012-.127-1.518-.351-1.902a1.957 1.957 0 0 0-.845-.777c-.4-.191-.908-.191-1.925-.191H4.805c-1.016 0-1.524 0-1.925.191-.353.17-.647.44-.844.777-.224.384-.267.89-.351 1.903Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'close':
      return (
        <svg
          role="presentation"
          strokeWidth={2}
          focusable="false"
          width={size ?? 20}
          height={size ?? 20}
          viewBox="0 0 24 24"
          fill="none"
          className={cn('icon icon-close', className)}
          {...props}
        >
          <path d="M17.658 6.343 6.344 17.657M17.658 17.657 6.344 6.343" stroke="currentColor" />
        </svg>
      )
    case 'delete':
      return (
        <svg
          role="presentation"
          strokeWidth={2}
          focusable="false"
          width={size ?? 10}
          height={size ?? 10}
          viewBox="0 0 10 10"
          fill="none"
          className={cn('icon icon-delete', className)}
          {...props}
        >
          <path d="m.757.757 8.486 8.486m-8.486 0L9.243.757" stroke="currentColor" />
        </svg>
      )
    case 'chevron-bottom':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 10}
          height={size ? Math.round((size * 7) / 10) : 7}
          viewBox="0 0 10 7"
          fill="none"
          className={cn('icon icon-chevron-bottom', className)}
          {...props}
        >
          <path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
      )
    case 'chevron-left':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 7}
          height={size ? Math.round((size * 10) / 7) : 10}
          viewBox="0 0 7 10"
          fill="none"
          className={cn('icon icon-chevron-left', rtlClass, className)}
          {...props}
        >
          <path d="M6 1 2 5l4 4" fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
      )
    case 'chevron-right':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 7}
          height={size ? Math.round((size * 10) / 7) : 10}
          viewBox="0 0 7 10"
          fill="none"
          className={cn('icon icon-chevron-right', rtlClass, className)}
          {...props}
        >
          <path d="m1 9 4-4-4-4" fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
      )
    case 'chevron-right-small':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 5}
          height={size ? Math.round((size * 8) / 5) : 8}
          viewBox="0 0 5 8"
          fill="none"
          className={cn('icon icon-chevron-right-small', rtlClass, className)}
          {...props}
        >
          <path d="m.75 7 3-3-3-3" fill="none" stroke="currentColor" strokeWidth={1.5} />
        </svg>
      )
    case 'chevron-left-small':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 5}
          height={size ? Math.round((size * 8) / 5) : 8}
          viewBox="0 0 5 8"
          fill="none"
          className={cn('icon icon-chevron-left-small', rtlClass, className)}
          {...props}
        >
          <path d="M4.25 1 1.25 4l3 3" fill="none" stroke="currentColor" strokeWidth={1.5} />
        </svg>
      )
    case 'facebook':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-facebook', className)}
          {...props}
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10.183 21.85v-8.868H7.2V9.526h2.983V6.982a4.17 4.17 0 0 1 4.44-4.572 22.33 22.33 0 0 1 2.667.144v3.084h-1.83a1.44 1.44 0 0 0-1.713 1.68v2.208h3.423l-.447 3.456h-2.97v8.868h-3.57Z"
            fill="currentColor"
          />
        </svg>
      )
    case 'instagram':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-instagram', className)}
          {...props}
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.4c-2.607 0-2.934.011-3.958.058-1.022.046-1.72.209-2.33.446a4.705 4.705 0 0 0-1.7 1.107 4.706 4.706 0 0 0-1.108 1.7c-.237.611-.4 1.31-.446 2.331C2.41 9.066 2.4 9.392 2.4 12c0 2.607.011 2.934.058 3.958.046 1.022.209 1.72.446 2.33a4.706 4.706 0 0 0 1.107 1.7c.534.535 1.07.863 1.7 1.108.611.237 1.309.4 2.33.446 1.025.047 1.352.058 3.959.058s2.934-.011 3.958-.058c1.022-.046 1.72-.209 2.33-.446a4.706 4.706 0 0 0 1.7-1.107 4.706 4.706 0 0 0 1.108-1.7c.237-.611.4-1.31.446-2.33.047-1.025.058-1.352.058-3.959s-.011-2.934-.058-3.958c-.047-1.022-.209-1.72-.446-2.33a4.706 4.706 0 0 0-1.107-1.7 4.705 4.705 0 0 0-1.7-1.108c-.611-.237-1.31-.4-2.331-.446C14.934 2.41 14.608 2.4 12 2.4Zm0 1.73c2.563 0 2.867.01 3.88.056.935.042 1.443.199 1.782.33.448.174.768.382 1.104.718.336.336.544.656.718 1.104.131.338.287.847.33 1.783.046 1.012.056 1.316.056 3.879 0 2.563-.01 2.867-.056 3.88-.043.935-.199 1.444-.33 1.782a2.974 2.974 0 0 1-.719 1.104 2.974 2.974 0 0 1-1.103.718c-.339.131-.847.288-1.783.33-1.012.046-1.316.056-3.88.056-2.563 0-2.866-.01-3.878-.056-.936-.042-1.445-.199-1.783-.33a2.974 2.974 0 0 1-1.104-.718 2.974 2.974 0 0 1-.718-1.104c-.131-.338-.288-.847-.33-1.783-.047-1.012-.056-1.316-.056-3.879 0-2.563.01-2.867.056-3.88.042-.935.199-1.443.33-1.782.174-.448.382-.768.718-1.104a2.974 2.974 0 0 1 1.104-.718c.338-.131.847-.288 1.783-.33C9.133 4.14 9.437 4.13 12 4.13Zm0 11.07a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Zm0-8.13a4.93 4.93 0 1 0 0 9.86 4.93 4.93 0 0 0 0-9.86Zm6.276-.194a1.152 1.152 0 1 1-2.304 0 1.152 1.152 0 0 1 2.304 0Z"
            fill="currentColor"
          />
        </svg>
      )
    case 'pinterest':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-pinterest', className)}
          {...props}
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M11.765 2.401c3.59-.054 5.837 1.4 6.895 3.95.349.842.722 2.39.442 3.675-.112.512-.144 1.048-.295 1.53-.308.983-.708 1.853-1.238 2.603-.72 1.02-1.81 1.706-3.182 2.052-1.212.305-2.328-.152-2.976-.643-.206-.156-.483-.36-.56-.643h-.029c-.046.515-.244 1.062-.383 1.531-.193.65-.23 1.321-.472 1.929a12.345 12.345 0 0 1-.942 1.868c-.184.302-.692 1.335-1.061 1.347-.04-.078-.057-.108-.06-.245-.118-.19-.035-.508-.087-.766-.082-.4-.145-1.123-.06-1.53v-.643c.096-.442.092-.894.207-1.317.25-.92.39-1.895.648-2.848.249-.915.477-1.916.678-2.847.045-.21-.21-.815-.265-1.041-.174-.713-.042-1.7.176-2.236.275-.674 1.08-1.703 2.122-1.439.838.212 1.371 1.118 1.09 2.266-.295 1.205-.677 2.284-.943 3.49-.068.311.05.641.118.827.248.672 1 1.324 2.004 1.072 1.52-.383 2.193-1.76 2.652-3.246.124-.402.109-.781.206-1.225.204-.935.118-2.331-.177-3.061-.472-1.17-1.353-1.92-2.563-2.328L12.707 4.3c-.56-.128-1.626.064-2.004.183-1.69.535-2.737 1.427-3.388 3.032-.222.546-.344 1.1-.383 1.868l-.03.276c.13.686.144 1.14.413 1.653.132.252.447.451.5.765.032.185-.104.464-.147.613-.065.224-.041.48-.147.673-.192.349-.714.087-.943-.061-1.192-.77-2.175-2.995-1.62-5.144.085-.332.09-.62.206-.919.723-1.844 1.802-2.978 3.359-3.95.583-.364 1.37-.544 2.092-.734l1.149-.154Z"
            fill="currentColor"
          />
        </svg>
      )
    case 'tiktok':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-tiktok', className)}
          {...props}
        >
          <path
            d="M20.027 10.168a5.125 5.125 0 0 1-4.76-2.294v7.893a5.833 5.833 0 1 1-5.834-5.834c.122 0 .241.011.361.019v2.874c-.12-.014-.237-.036-.36-.036a2.977 2.977 0 0 0 0 5.954c1.644 0 3.096-1.295 3.096-2.94L12.56 2.4h2.75a5.122 5.122 0 0 0 4.72 4.573v3.195"
            fill="currentColor"
          />
        </svg>
      )
    case 'whatsapp':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-whatsapp', className)}
          {...props}
        >
          <path
            fill="currentColor"
            d="M12.03 2a9.97 9.97 0 0 0-8.46 15.27L2 22l4.86-1.53A9.97 9.97 0 1 0 12.03 2Zm5.8 14.12c-.25.7-1.45 1.33-2 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13s.78-2.22 1.06-2.52c.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.08.93 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z"
          />
        </svg>
      )
    case 'picto-box':
      return (
        <svg
          role="presentation"
          fill="none"
          focusable="false"
          strokeWidth={1.5}
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-picto-box', className)}
          {...props}
        >
          <path
            d="M2.22 5.472a.742.742 0 0 0-.33.194.773.773 0 0 0-.175.48c-.47 4.515-.48 7.225 0 11.707a.792.792 0 0 0 .505.737l9.494 3.696.285.079.286-.08 9.494-3.694a.806.806 0 0 0 .505-.737c.5-4.537.506-7.153 0-11.648a.765.765 0 0 0-.175-.542.739.739 0 0 0-.33-.257v.002"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.269 5.997a.771.771 0 0 0-.16-.335.744.744 0 0 0-.33-.257l-9.494-3.629a.706.706 0 0 0-.571 0L6.967 3.623 2.22 5.47a.742.742 0 0 0-.33.192.771.771 0 0 0-.16.336.806.806 0 0 0 .49.592l9.494 3.696h.57l5.216-2.03L21.78 6.59a.794.794 0 0 0 .492-.593h-.002Z"
            fill="currentColor"
            fillOpacity={0.12}
          />
          <path
            d="m17.5 8.255-5.215 2.03h-.571L2.22 6.59a.806.806 0 0 1-.49-.592.771.771 0 0 1 .16-.336.742.742 0 0 1 .33-.192l4.747-1.847M17.5 8.255 21.78 6.59a.794.794 0 0 0 .492-.593h-.002a.771.771 0 0 0-.16-.335.744.744 0 0 0-.33-.257l-9.494-3.629a.706.706 0 0 0-.571 0L6.967 3.623M17.5 8.255 6.967 3.623M12 22.365v-12.08M15.5 17l4-1.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'picto-customer-support':
      return (
        <svg
          role="presentation"
          fill="none"
          focusable="false"
          strokeWidth={1.5}
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-picto-customer-support', className)}
          {...props}
        >
          <path
            d="M1.714 14.143c0-3.919 2.613-4.898 3.92-4.898 2.35 0 2.938 1.96 2.938 2.938v3.92c0 2.35-1.96 2.938-2.939 2.938-1.306 0-3.919-.98-3.919-4.898ZM22.286 14.143c0-3.919-2.613-4.898-3.92-4.898-2.35 0-2.937 1.96-2.937 2.938v3.92c0 2.35 1.96 2.938 2.938 2.938 1.306 0 3.919-.98 3.919-4.898Z"
            fill="currentColor"
            fillOpacity={0.12}
          />
          <path
            d="M1.714 14.143c0-3.919 2.613-4.898 3.92-4.898 2.35 0 2.938 1.96 2.938 2.938v3.92c0 2.35-1.96 2.938-2.939 2.938-1.306 0-3.919-.98-3.919-4.898ZM22.286 14.143c0-3.919-2.613-4.898-3.92-4.898-2.35 0-2.937 1.96-2.937 2.938v3.92c0 2.35 1.96 2.938 2.938 2.938 1.306 0 3.919-.98 3.919-4.898Z"
            stroke="currentColor"
          />
          <path
            d="M2.38 11.263C2.524 6.537 4.929 1.286 12 1.286c7.06 0 9.468 5.232 9.617 9.951m.106 5.666s.134 3.079-1.447 4.42c-1.58 1.336-5.57 1.31-5.57 1.31"
            stroke="currentColor"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'picto-love':
      return (
        <svg
          role="presentation"
          fill="none"
          focusable="false"
          strokeWidth={1.5}
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-picto-love', className)}
          {...props}
        >
          <path
            d="M12 5.457C6.823-.895 1.358 3.619 1.286 8.484c0 7.24 8.665 13.185 10.714 13.185 2.049 0 10.714-5.946 10.714-13.187C22.642 3.617 17.177-.895 12 5.457Z"
            fill="currentColor"
            fillOpacity={0.12}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'picto-lock':
      return (
        <svg
          role="presentation"
          fill="none"
          focusable="false"
          strokeWidth={1.5}
          width={size ?? 24}
          height={size ?? 24}
          viewBox="0 0 24 24"
          className={cn('icon icon-picto-lock', className)}
          {...props}
        >
          <path
            d="M3.236 18.182a5.071 5.071 0 0 0 4.831 4.465 114.098 114.098 0 0 0 7.865-.001 5.07 5.07 0 0 0 4.831-4.464 23.03 23.03 0 0 0 .165-2.611c0-.881-.067-1.752-.165-2.61a5.07 5.07 0 0 0-4.83-4.465c-1.311-.046-2.622-.07-3.933-.069a109.9 109.9 0 0 0-3.933.069 5.07 5.07 0 0 0-4.83 4.466 23.158 23.158 0 0 0-.165 2.609c0 .883.067 1.754.164 2.61Z"
            fill="currentColor"
            fillOpacity={0.12}
            stroke="currentColor"
          />
          <path
            d="M17 8.43V6.285A5 5 0 0 0 7 6.286V8.43"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 17.714a2.143 2.143 0 1 0 0-4.286 2.143 2.143 0 0 0 0 4.286Z"
            stroke="currentColor"
          />
        </svg>
      )
    case 'star':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 15}
          height={size ?? 15}
          viewBox="0 0 15 14"
          className={cn('icon icon-star', className)}
          {...props}
        >
          <path
            d="m7.5 0 2.11 4.62L14.5 5.2l-3.6 3.36.96 4.94L7.5 11.04 3.14 13.5l.96-4.94L.5 5.2l4.89-.58L7.5 0Z"
            fill="currentColor"
          />
        </svg>
      )
    case 'plus':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 12}
          height={size ?? 12}
          viewBox="0 0 12 12"
          fill="none"
          className={cn('icon icon-plus', className)}
          {...props}
        >
          <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
      )
    case 'minus':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 12}
          height={size ?? 12}
          viewBox="0 0 12 12"
          fill="none"
          className={cn('icon icon-minus', className)}
          {...props}
        >
          <path d="M1 6h10" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
      )
    case 'check':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 14}
          height={size ?? 14}
          viewBox="0 0 14 14"
          fill="none"
          className={cn('icon icon-check', className)}
          {...props}
        >
          <path
            d="M2.5 7.5 5.5 10.5 11.5 3.5"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'filter':
      return (
        <svg
          role="presentation"
          focusable="false"
          width={size ?? 18}
          height={size ?? 18}
          viewBox="0 0 18 18"
          fill="none"
          className={cn('icon icon-filter', className)}
          {...props}
        >
          <path
            d="M2 4.5h14M4.5 9h9M7 13.5h4"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </svg>
      )
  }
}
