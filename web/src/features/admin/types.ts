export type Locale = 'en' | 'ar'

export interface TranslatableText {
  en: string
  ar: string
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: PaginationMeta
}

export type ProductStatus = 'draft' | 'active' | 'archived'

export interface AdminProductImage {
  id: number
  product_id?: number
  path: string
  url: string
  alt: TranslatableText | string | null
  position: number
}

export interface AdminProductCollectionRef {
  id: number
  handle: string
  title: TranslatableText | string
}

export interface AdminProduct {
  id: number
  handle: string
  title: TranslatableText
  description: TranslatableText | null
  vendor: string | null
  product_type: string | null
  price: number // fils
  compare_at_price: number | null // fils
  stock: number
  sku: string | null
  status: ProductStatus
  tags: string[]
  seo: { title?: TranslatableText | null; description?: TranslatableText | null } | null
  images?: AdminProductImage[]
  collections?: AdminProductCollectionRef[]
  collection_ids?: number[]
  created_at?: string
  updated_at?: string
}

export interface AdminProductPayload {
  handle: string
  title: TranslatableText
  description: TranslatableText | null
  vendor: string | null
  product_type: string | null
  price: number
  compare_at_price: number | null
  stock: number
  sku: string | null
  status: ProductStatus
  tags: string[]
  collection_ids: number[]
}

export interface AdminCollection {
  id: number
  handle: string
  title: TranslatableText
  description: TranslatableText | null
  image: string | null
  sort_order: number
  is_published: boolean
  products_count?: number
  products?: Array<{
    id: number
    handle: string
    title: TranslatableText | string
    price: number
    images?: AdminProductImage[]
    pivot?: { position: number }
  }>
  created_at?: string
  updated_at?: string
}

export interface AdminCollectionPayload {
  handle: string
  title: TranslatableText
  description: TranslatableText | null
  image: string | null
  sort_order: number
  is_published: boolean
  product_ids?: number[]
}

export interface AdminReview {
  id: number
  product_id: number
  product?: { id: number; handle: string; title: TranslatableText | string }
  author_name: string
  rating: number
  title: string | null
  body: string
  is_published: boolean
  created_at: string
}

export type PageType = 'page' | 'policy'

export interface AdminPage {
  id: number
  handle: string
  type: PageType
  title: TranslatableText
  body: TranslatableText
  is_published: boolean
  seo: { title?: TranslatableText | null; description?: TranslatableText | null } | null
  created_at?: string
  updated_at?: string
}

export interface AdminPagePayload {
  handle: string
  type: PageType
  title: TranslatableText
  body: TranslatableText
  is_published: boolean
}

export interface AdminBlogPost {
  id: number
  handle: string
  title: TranslatableText
  excerpt: TranslatableText | null
  body: TranslatableText
  image: string | null
  author: string | null
  published_at: string | null
  created_at?: string
  updated_at?: string
}

export interface AdminBlogPostPayload {
  handle: string
  title: TranslatableText
  excerpt: TranslatableText | null
  body: TranslatableText
  image: string | null
  author: string | null
  published_at: string | null
}

export interface AdminMenuItem {
  title: TranslatableText
  url: string
  children: AdminMenuItem[]
}

export interface AdminMenu {
  id: number
  handle: string
  items: AdminMenuItem[]
}

export interface AdminHomeSection {
  id: number
  type: string
  position: number
  is_visible: boolean
  settings: Record<string, unknown>
}

export interface AdminOrderItem {
  id?: number
  product_id: number | null
  title: string
  variant_title: string | null
  unit_price: number
  quantity: number
  line_total: number
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'

export interface AdminOrder {
  id: number
  number: string
  status: OrderStatus
  payment_method: 'cod' | string
  email: string
  phone: string
  subtotal: number
  shipping: number
  total: number
  shipping_address: Record<string, string>
  notes: string | null
  items?: AdminOrderItem[]
  user?: { id: number; name: string; email: string } | null
  created_at: string
  updated_at?: string
}

export type FormSubmissionType = 'contact' | 'complaint' | 'careers' | 'influencer' | 'newsletter'

export interface AdminFormSubmission {
  id: number
  type: FormSubmissionType
  name: string | null
  email: string | null
  phone: string | null
  payload: Record<string, unknown>
  ip?: string | null
  handled_at: string | null
  created_at: string
}

export interface AdminUser {
  id: number
  name: string
  email: string
  phone: string | null
  roles: string[]
  permissions?: string[]
  created_at?: string
}

export interface AdminRole {
  id: number
  name: string
  permissions: string[]
}

export interface AdminPermissionItem {
  id: number
  name: string
}

export interface DashboardStats {
  orders_today: number
  orders_month: number
  revenue_today?: number
  revenue_month: number
  pending_orders?: number
  total_products?: number
  top_products: Array<{
    product_id: number | null
    title: string
    total_qty?: number
    quantity?: number
    total_revenue?: number
  }>
  latest_orders: AdminOrder[]
}
