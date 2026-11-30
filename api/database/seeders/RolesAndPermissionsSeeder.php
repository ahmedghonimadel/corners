<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    public const GUARD = 'web';

    /** @var list<string> */
    public const PERMISSIONS = [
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
    ];

    /** @var array<string, list<string>> */
    public const ROLE_PERMISSIONS = [
        'super-admin' => [],
        'admin' => [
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
        ],
        'catalog-manager' => [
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
        ],
        'order-manager' => [
            'dashboard.view',
            'orders.view',
            'orders.update',
            'orders.confirm',
        ],
        // Sales team: confirms COD orders and follows up abandoned carts and leads.
        // No catalog, content, settings or user management.
        'sales' => [
            'dashboard.view',
            'orders.view',
            'orders.confirm',
            'carts.view',
            'carts.follow_up',
            'leads.view',
            'leads.create',
            'leads.update',
            'forms.view',
            'forms.update',
        ],
        'content-editor' => [
            'dashboard.view',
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
        ],
        'support' => [
            'dashboard.view',
            'orders.view',
            'forms.view',
            'forms.update',
            'reviews.moderate',
            'users.view',
        ],
        'customer' => [],
    ];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::PERMISSIONS as $permissionName) {
            Permission::findOrCreate($permissionName, self::GUARD);
        }

        foreach (self::ROLE_PERMISSIONS as $roleName => $permissions) {
            $role = Role::findOrCreate($roleName, self::GUARD);
            $role->syncPermissions($permissions);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
