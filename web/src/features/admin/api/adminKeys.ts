export const adminKeys = {
  all: ['admin'] as const,
  dashboard: () => [...adminKeys.all, 'dashboard'] as const,

  products: () => [...adminKeys.all, 'products'] as const,
  productsList: (filters: Record<string, unknown>) =>
    [...adminKeys.products(), 'list', filters] as const,
  productDetail: (id: number | string) => [...adminKeys.products(), 'detail', id] as const,

  collections: () => [...adminKeys.all, 'collections'] as const,
  collectionsList: (filters?: Record<string, unknown>) =>
    [...adminKeys.collections(), 'list', filters ?? {}] as const,
  collectionDetail: (id: number | string) => [...adminKeys.collections(), 'detail', id] as const,

  reviews: () => [...adminKeys.all, 'reviews'] as const,
  reviewsList: (filters: Record<string, unknown>) =>
    [...adminKeys.reviews(), 'list', filters] as const,

  pages: () => [...adminKeys.all, 'pages'] as const,
  pagesList: (filters: Record<string, unknown>) =>
    [...adminKeys.pages(), 'list', filters] as const,
  pageDetail: (id: number | string) => [...adminKeys.pages(), 'detail', id] as const,

  blogPosts: () => [...adminKeys.all, 'blog-posts'] as const,
  blogPostsList: (filters: Record<string, unknown>) =>
    [...adminKeys.blogPosts(), 'list', filters] as const,
  blogPostDetail: (id: number | string) => [...adminKeys.blogPosts(), 'detail', id] as const,

  menus: () => [...adminKeys.all, 'menus'] as const,
  menuDetail: (handle: string) => [...adminKeys.menus(), handle] as const,

  homeSections: () => [...adminKeys.all, 'home-sections'] as const,

  settings: () => [...adminKeys.all, 'settings'] as const,
  settingKey: (key: string) => [...adminKeys.settings(), key] as const,

  orders: () => [...adminKeys.all, 'orders'] as const,
  ordersList: (filters: Record<string, unknown>) =>
    [...adminKeys.orders(), 'list', filters] as const,
  orderDetail: (id: number | string) => [...adminKeys.orders(), 'detail', id] as const,

  forms: () => [...adminKeys.all, 'form-submissions'] as const,
  formsList: (filters: Record<string, unknown>) =>
    [...adminKeys.forms(), 'list', filters] as const,
  formDetail: (id: number | string) => [...adminKeys.forms(), 'detail', id] as const,

  users: () => [...adminKeys.all, 'users'] as const,
  usersList: (filters: Record<string, unknown>) =>
    [...adminKeys.users(), 'list', filters] as const,

  roles: () => [...adminKeys.all, 'roles'] as const,
  permissions: () => [...adminKeys.all, 'permissions'] as const,
}
