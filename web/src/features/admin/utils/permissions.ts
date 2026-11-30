export interface PermissionSubject {
  roles?: string[]
  permissions?: string[]
}

export const ADMIN_PERMISSIONS = [
  'dashboard.view',
  'products.view',
  'products.create',
  'products.update',
  'products.delete',
  'collections.view',
  'collections.create',
  'collections.update',
  'collections.delete',
  'reviews.moderate',
  'pages.view',
  'pages.create',
  'pages.update',
  'pages.delete',
  'blog.view',
  'blog.create',
  'blog.update',
  'blog.delete',
  'menus.update',
  'settings.update',
  'home.update',
  'orders.view',
  'orders.update',
  'orders.confirm',
  'carts.view',
  'carts.follow_up',
  'leads.view',
  'leads.create',
  'leads.update',
  'leads.assign',
  'leads.delete',
  'forms.view',
  'forms.update',
  'users.view',
  'users.update',
  'roles.manage',
] as const

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]

/**
 * Checks if an authenticated user has the given permission.
 * `super-admin` implicitly has every permission via Laravel Gate::before.
 */
export function can(user: PermissionSubject | null | undefined, permission: string): boolean {
  if (!user) return false
  if (user.roles?.includes('super-admin')) return true
  return user.permissions?.includes(permission) ?? false
}

export function canAny(user: PermissionSubject | null | undefined, permissions: readonly string[]): boolean {
  return permissions.some((p) => can(user, p))
}
