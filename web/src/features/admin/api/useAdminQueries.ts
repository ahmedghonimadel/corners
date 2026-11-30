import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type {
  AdminBlogPost,
  AdminBlogPostPayload,
  AdminCollection,
  AdminCollectionPayload,
  AdminFormSubmission,
  AdminHomeSection,
  AdminMenu,
  AdminMenuItem,
  AdminOrder,
  AdminPage,
  AdminPagePayload,
  AdminPermissionItem,
  AdminProduct,
  AdminProductImage,
  AdminProductPayload,
  AdminReview,
  AdminRole,
  AdminUser,
  DashboardStats,
  OrderStatus,
  PaginatedResponse,
} from '../types'
import { adminKeys } from './adminKeys'

function unwrapData<T>(payload: { data: T } | T): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data
  }
  return payload as T
}

// Dashboard
export function useDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: adminKeys.dashboard(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: DashboardStats } | DashboardStats>('/admin/dashboard')
      return unwrapData(data)
    },
  })
}

// Products
export interface ProductFilters {
  q?: string
  status?: string
  page?: number
  per_page?: number
}

export function useProductsQuery(filters: ProductFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.productsList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminProduct>>('/admin/products', {
        params: {
          q: filters.q || undefined,
          status: filters.status || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 15,
        },
      })
      return data
    },
  })
}

export function useProductQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: adminKeys.productDetail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminProduct }>(`/admin/products/${id}`)
      return data.data
    },
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: AdminProductPayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: AdminProduct }>('/admin/products', payload)
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.products() })
    },
  })
}

export function useUpdateProduct(id: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<AdminProductPayload>) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminProduct }>(`/admin/products/${id}`, payload)
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.productDetail(id), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.products() })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await ensureCsrf()
      await api.delete(`/admin/products/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.products() })
    },
  })
}

export function useUploadProductImage(productId: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      file,
      altEn,
      altAr,
    }: {
      file: File
      altEn?: string
      altAr?: string
    }) => {
      await ensureCsrf()
      const formData = new FormData()
      formData.append('image', file)
      if (altEn) formData.append('alt[en]', altEn)
      if (altAr) formData.append('alt[ar]', altAr)
      const { data } = await api.post<{ data: AdminProductImage }>(
        `/admin/products/${productId}/images`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.productDetail(productId) })
      await qc.invalidateQueries({ queryKey: adminKeys.products() })
    },
  })
}

export function useDeleteProductImage(productId: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (imageId: number) => {
      await ensureCsrf()
      await api.delete(`/admin/products/${productId}/images/${imageId}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.productDetail(productId) })
      await qc.invalidateQueries({ queryKey: adminKeys.products() })
    },
  })
}

export function useReorderProductImages(productId: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: number[]) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminProductImage[] }>(
        `/admin/products/${productId}/images/reorder`,
        { ids },
      )
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.productDetail(productId) })
      await qc.invalidateQueries({ queryKey: adminKeys.products() })
    },
  })
}

// Collections
export interface CollectionFilters {
  q?: string
  page?: number
  per_page?: number
}

export function useCollectionsQuery(filters: CollectionFilters = {}, enabled = true) {
  return useQuery({
    queryKey: adminKeys.collectionsList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminCollection>>('/admin/collections', {
        params: {
          q: filters.q || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 50,
        },
      })
      return data
    },
  })
}

export function useCollectionQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: adminKeys.collectionDetail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminCollection }>(`/admin/collections/${id}`)
      return data.data
    },
  })
}

export function useCreateCollection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: AdminCollectionPayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: AdminCollection }>('/admin/collections', payload)
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.collections() })
    },
  })
}

export function useUpdateCollection(id: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<AdminCollectionPayload>) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminCollection }>(`/admin/collections/${id}`, payload)
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.collectionDetail(id), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.collections() })
    },
  })
}

export function useSyncCollectionProducts(collectionId: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (products: Array<{ id: number; position: number }>) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminCollection }>(
        `/admin/collections/${collectionId}/products`,
        { products },
      )
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.collectionDetail(collectionId), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.collections() })
    },
  })
}

export function useDeleteCollection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await ensureCsrf()
      await api.delete(`/admin/collections/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.collections() })
    },
  })
}

// Reviews
export interface ReviewFilters {
  q?: string
  is_published?: string
  page?: number
  per_page?: number
}

export function useReviewsQuery(filters: ReviewFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.reviewsList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminReview>>('/admin/reviews', {
        params: {
          q: filters.q || undefined,
          is_published:
            filters.is_published === 'true'
              ? 1
              : filters.is_published === 'false'
                ? 0
                : undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
        },
      })
      return data
    },
  })
}

export function useUpdateReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, is_published }: { id: number; is_published: boolean }) => {
      await ensureCsrf()
      const { data } = await api.patch<{ data: AdminReview }>(`/admin/reviews/${id}`, {
        is_published,
      })
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.reviews() })
    },
  })
}

export function useDeleteReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await ensureCsrf()
      await api.delete(`/admin/reviews/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.reviews() })
    },
  })
}

// Pages & Policies
export interface PageFilters {
  q?: string
  type?: string
  page?: number
  per_page?: number
}

export function usePagesQuery(filters: PageFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.pagesList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminPage>>('/admin/pages', {
        params: {
          q: filters.q || undefined,
          type: filters.type || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
        },
      })
      return data
    },
  })
}

export function usePageQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: adminKeys.pageDetail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminPage }>(`/admin/pages/${id}`)
      return data.data
    },
  })
}

export function useCreatePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: AdminPagePayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: AdminPage }>('/admin/pages', payload)
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.pages() })
    },
  })
}

export function useUpdatePage(id: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<AdminPagePayload>) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminPage }>(`/admin/pages/${id}`, payload)
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.pageDetail(id), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.pages() })
    },
  })
}

export function useDeletePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await ensureCsrf()
      await api.delete(`/admin/pages/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.pages() })
    },
  })
}

// Blog posts
export interface BlogPostFilters {
  q?: string
  page?: number
  per_page?: number
}

export function useBlogPostsQuery(filters: BlogPostFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.blogPostsList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminBlogPost>>('/admin/blog-posts', {
        params: {
          q: filters.q || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
        },
      })
      return data
    },
  })
}

export function useBlogPostQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: adminKeys.blogPostDetail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminBlogPost }>(`/admin/blog-posts/${id}`)
      return data.data
    },
  })
}

export function useCreateBlogPost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: AdminBlogPostPayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: AdminBlogPost }>('/admin/blog-posts', payload)
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.blogPosts() })
    },
  })
}

export function useUpdateBlogPost(id: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<AdminBlogPostPayload>) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminBlogPost }>(`/admin/blog-posts/${id}`, payload)
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.blogPostDetail(id), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.blogPosts() })
    },
  })
}

export function useDeleteBlogPost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await ensureCsrf()
      await api.delete(`/admin/blog-posts/${id}`)
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.blogPosts() })
    },
  })
}

// Menus
export function useMenusQuery(enabled = true) {
  return useQuery({
    queryKey: adminKeys.menus(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminMenu[] }>('/admin/menus')
      return data.data
    },
  })
}

export function useMenuQuery(handle: string, enabled = true) {
  return useQuery({
    queryKey: adminKeys.menuDetail(handle),
    enabled: enabled && Boolean(handle),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminMenu }>(`/admin/menus/${handle}`)
      return data.data
    },
  })
}

export function useUpdateMenu(handle: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (items: AdminMenuItem[]) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminMenu }>(`/admin/menus/${handle}`, { items })
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.menuDetail(handle), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.menus() })
    },
  })
}

// Home Sections
export function useHomeSectionsQuery(enabled = true) {
  return useQuery({
    queryKey: adminKeys.homeSections(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminHomeSection[] }>('/admin/home-sections')
      return data.data
    },
  })
}

export function useUpdateHomeSection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      is_visible,
      position,
      settings,
    }: {
      id: number
      is_visible?: boolean
      position?: number
      settings?: Record<string, unknown>
    }) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminHomeSection }>(`/admin/home-sections/${id}`, {
        is_visible,
        position,
        settings,
      })
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.homeSections() })
    },
  })
}

export function useReorderHomeSections() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: number[]) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminHomeSection[] }>('/admin/home-sections/reorder', {
        ids,
      })
      return data.data
    },
    onSuccess: async (sections) => {
      qc.setQueryData(adminKeys.homeSections(), sections)
    },
  })
}

// Settings
export interface AdminSettingRecord {
  id: number
  key: string
  value: Record<string, unknown>
}

export function useSettingsListQuery(enabled = true) {
  return useQuery({
    queryKey: adminKeys.settings(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminSettingRecord[] }>('/admin/settings')
      return data.data
    },
  })
}

export function useSettingQuery(key: string, enabled = true) {
  return useQuery({
    queryKey: adminKeys.settingKey(key),
    enabled: enabled && Boolean(key),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminSettingRecord }>(`/admin/settings/${key}`)
      return data.data
    },
  })
}

export function useUpdateSetting(key: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (value: Record<string, unknown>) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminSettingRecord }>(`/admin/settings/${key}`, {
        value,
      })
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.settingKey(key), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.settings() })
    },
  })
}

// Orders
export interface OrderFilters {
  q?: string
  status?: string
  page?: number
  per_page?: number
}

export function useOrdersQuery(filters: OrderFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.ordersList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminOrder>>('/admin/orders', {
        params: {
          q: filters.q || undefined,
          search: filters.q || undefined,
          status: filters.status || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
        },
      })
      return data
    },
  })
}

export function useOrderQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: adminKeys.orderDetail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminOrder }>(`/admin/orders/${id}`)
      return data.data
    },
  })
}

export function useUpdateOrderStatus(id: number | string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (status: OrderStatus) => {
      await ensureCsrf()
      const { data } = await api.patch<{ data: AdminOrder }>(`/admin/orders/${id}`, { status })
      return data.data
    },
    onSuccess: async (updated) => {
      qc.setQueryData(adminKeys.orderDetail(id), updated)
      await qc.invalidateQueries({ queryKey: adminKeys.orders() })
      await qc.invalidateQueries({ queryKey: adminKeys.dashboard() })
    },
  })
}

// Form Submissions
export interface FormSubmissionFilters {
  type?: string
  handled?: string
  page?: number
  per_page?: number
}

export function useFormSubmissionsQuery(filters: FormSubmissionFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.formsList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminFormSubmission>>(
        '/admin/form-submissions',
        {
          params: {
            type: filters.type || undefined,
            handled: filters.handled || undefined,
            page: filters.page ?? 1,
            per_page: filters.per_page ?? 20,
          },
        },
      )
      return data
    },
  })
}

export function useUpdateFormSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, handled }: { id: number; handled: boolean }) => {
      await ensureCsrf()
      const { data } = await api.patch<{ data: AdminFormSubmission }>(
        `/admin/form-submissions/${id}`,
        { handled },
      )
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.forms() })
    },
  })
}

// Users
export interface UserFilters {
  search?: string
  role?: string
  page?: number
  per_page?: number
}

export function useUsersQuery(filters: UserFilters, enabled = true) {
  return useQuery({
    queryKey: adminKeys.usersList({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AdminUser>>('/admin/users', {
        params: {
          search: filters.search || undefined,
          role: filters.role || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
        },
      })
      return data
    },
  })
}

export function useUpdateUserRoles() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, roles }: { id: number; roles: string[] }) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminUser }>(`/admin/users/${id}`, { roles })
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.users() })
    },
  })
}

// Roles & Permissions
export function useRolesQuery(enabled = true) {
  return useQuery({
    queryKey: adminKeys.roles(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminRole[] }>('/admin/roles')
      return data.data
    },
  })
}

export function usePermissionsQuery(enabled = true) {
  return useQuery({
    queryKey: adminKeys.permissions(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: AdminPermissionItem[] }>('/admin/permissions')
      return data.data
    },
  })
}

export function useUpdateRolePermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, permissions }: { id: number; permissions: string[] }) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: AdminRole }>(`/admin/roles/${id}`, { permissions })
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: adminKeys.roles() })
    },
  })
}
