import { describe, expect, it } from 'vitest'
import { can, canAny } from '../utils/permissions'

describe('admin permission helpers', () => {
  it('returns false for null or undefined user', () => {
    expect(can(null, 'dashboard.view')).toBe(false)
    expect(can(undefined, 'products.update')).toBe(false)
  })

  it('grants any permission to super-admin role', () => {
    const superAdmin = { roles: ['super-admin'], permissions: [] }
    expect(can(superAdmin, 'dashboard.view')).toBe(true)
    expect(can(superAdmin, 'products.update')).toBe(true)
    expect(can(superAdmin, 'roles.manage')).toBe(true)
  })

  it('checks explicit permissions for non-super-admin users', () => {
    const catalogManager = {
      roles: ['catalog-manager'],
      permissions: ['dashboard.view', 'products.view', 'products.update'],
    }
    expect(can(catalogManager, 'dashboard.view')).toBe(true)
    expect(can(catalogManager, 'products.update')).toBe(true)
    expect(can(catalogManager, 'products.delete')).toBe(false)
    expect(can(catalogManager, 'orders.view')).toBe(false)
  })

  it('checks whether user has any permission from a list', () => {
    const support = {
      roles: ['support'],
      permissions: ['dashboard.view', 'forms.view'],
    }
    expect(canAny(support, ['orders.view', 'forms.view'])).toBe(true)
    expect(canAny(support, ['products.create', 'roles.manage'])).toBe(false)
  })
})
