export type Money = {
  amount: number
  currency: 'AED'
}

export type Image = {
  url: string
  alt: string | null
}

export type ProductCard = {
  id: number
  handle: string
  title: string
  vendor: string | null
  price: Money
  compare_at_price: Money | null
  available: boolean
  images: Image[]
  rating: {
    average: number
    count: number
  }
}

export type Variant = {
  id: number
  title: string
  sku: string | null
  price: Money
  compare_at_price: Money | null
  available: boolean
  options: Record<string, string>
}

export type Product = ProductCard & {
  description_html: string | null
  product_type: string | null
  tags: string[]
  images: Image[]
  variants: Variant[]
  collections: { handle: string; title: string }[]
  related: ProductCard[]
}

export type Collection = {
  id: number
  handle: string
  title: string
  description_html: string | null
  image: Image | null
  products_count: number
}

export type Paginated<T> = {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export type CollectionWithProducts = Collection & {
  products: Paginated<ProductCard>
}

export type MenuItem = {
  title: string
  url: string
  children: MenuItem[]
  image?: Image | string | null
}

export type Settings = {
  brand: {
    name: string
    logo: string
    logo_white: string | null
  }
  announcement: {
    messages: string[]
  }
  contact: {
    email: string
    phone: string
    whatsapp: string | null
    address: string | null
  }
  social: Record<string, string>
  text_with_icons: {
    icon: string
    title: string
    text: string
  }[]
  newsletter: {
    title: string
    text: string
  }
}

export type HomeSectionType =
  | 'slideshow'
  | 'collection_list'
  | 'featured_collection'
  | 'image_with_text'
  | 'scrolling_text'
  | 'hot_spots'
  | 'shop_the_look'
  | 'images_with_text_scrolling'
  | 'revealed_image_on_scroll'
  | 'blog_posts'
  | 'faq'
  | 'rich_text'

export type BlogPostCard = {
  id: number
  handle: string
  title: string
  excerpt: string | null
  image: Image | null
  published_at: string
  author: string | null
}

export type BlogPost = BlogPostCard & {
  body_html: string
}

export type HomeSection = {
  id: number
  type: HomeSectionType
  settings: Record<string, unknown>
  products?: ProductCard[]
  collections?: Collection[]
  posts?: BlogPostCard[]
}

export type Page = {
  handle: string
  title: string
  body_html: string
  seo: {
    title: string | null
    description: string | null
  }
}

export type Review = {
  id: number
  author_name: string
  rating: number
  title: string | null
  body: string
  created_at: string
}

export type CartItem = {
  id: number
  product: ProductCard
  variant: Variant | null
  quantity: number
  unit_price: Money
  line_total: Money
}

export type Cart = {
  token: string
  items: CartItem[]
  item_count: number
  subtotal: Money
}

export type Order = {
  number: string
  status: string
  payment_method: 'cod'
  email: string
  phone: string
  items: {
    title: string
    variant_title: string | null
    quantity: number
    unit_price: Money
    line_total: Money
  }[]
  subtotal: Money
  shipping: Money
  total: Money
  shipping_address: Record<string, string>
  created_at: string
}

export type User = {
  id: number
  name: string
  email: string
  phone: string | null
  roles: string[]
  permissions: string[]
}

export type SearchSuggestResult = {
  products: ProductCard[]
  collections: Collection[]
  pages: Pick<Page, 'handle' | 'title'>[]
}

export type ApiResponse<T> = {
  data: T
}
