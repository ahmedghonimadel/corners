<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\UserController;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class UsersTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);

        if (! Route::has('api.v1.admin.users.index')) {
            Route::prefix('api/v1/admin')
                ->as('api.v1.admin.')
                ->middleware(['api', 'auth:sanctum'])
                ->group(function (): void {
                    Route::get('users', [UserController::class, 'index'])
                        ->middleware('permission:users.view')
                        ->name('users.index');
                    Route::get('users/{user}', [UserController::class, 'show'])
                        ->middleware('permission:users.view')
                        ->name('users.show');
                    Route::put('users/{user}', [UserController::class, 'update'])
                        ->middleware('permission:users.update')
                        ->name('users.update');
                    Route::get('roles', [RoleController::class, 'index'])
                        ->middleware('permission:roles.manage')
                        ->name('roles.index');
                    Route::put('roles/{role}', [RoleController::class, 'update'])
                        ->middleware('permission:roles.manage')
                        ->name('roles.update');
                    Route::get('permissions', [PermissionController::class, 'index'])
                        ->middleware('permission:roles.manage')
                        ->name('permissions.index');
                });

            $this->app['router']->getRoutes()->refreshNameLookups();
        }
    }

    public function test_users_index_supports_search_and_pagination(): void
    {
        $support = User::factory()->create();
        $support->assignRole('support');

        $match = User::factory()->create([
            'name' => 'Zayd Al Mansoor',
            'email' => 'zayd@shaghaf.test',
        ]);
        $match->assignRole('customer');

        User::factory()->count(4)->create()->each(static fn (User $u) => $u->assignRole('customer'));

        $this->actingAs($support)
            ->getJson('/api/v1/admin/users?search=Zayd&per_page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $match->id)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.total', 1);

        $this->actingAs($support)
            ->getJson('/api/v1/admin/users?role=nonexistent')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_users_show_returns_user_with_roles_and_permissions(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $target = User::factory()->create();
        $target->assignRole('order-manager');

        $this->actingAs($admin)
            ->getJson("/api/v1/admin/users/{$target->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $target->id)
            ->assertJsonPath('data.roles', ['order-manager'])
            ->assertJsonFragment(['orders.view']);
    }

    public function test_admin_can_update_user_roles_but_cannot_escalate_to_super_admin(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $target = User::factory()->create();
        $target->assignRole('customer');

        $this->actingAs($admin)
            ->putJson("/api/v1/admin/users/{$target->id}", [
                'roles' => ['support', 'catalog-manager'],
            ])
            ->assertOk();

        $this->assertTrue($target->fresh()->hasAllRoles(['support', 'catalog-manager']));

        $this->actingAs($admin)
            ->putJson("/api/v1/admin/users/{$target->id}", [
                'roles' => ['super-admin'],
            ])
            ->assertForbidden();
    }

    public function test_super_admin_cannot_drop_their_own_super_admin_role(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('super-admin');

        $this->actingAs($superAdmin)
            ->putJson("/api/v1/admin/users/{$superAdmin->id}", [
                'roles' => ['admin'],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['roles']);

        $this->assertTrue($superAdmin->fresh()->hasRole('super-admin'));
    }

    public function test_roles_and_permissions_endpoints_work_and_super_admin_role_is_immutable(): void
    {
        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('super-admin');

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/roles')
            ->assertForbidden();

        $this->actingAs($superAdmin)
            ->getJson('/api/v1/admin/roles')
            ->assertOk()
            ->assertJsonCount(count(RolesAndPermissionsSeeder::ROLE_PERMISSIONS), 'data');

        $this->actingAs($superAdmin)
            ->getJson('/api/v1/admin/permissions')
            ->assertOk()
            ->assertJsonCount(count(RolesAndPermissionsSeeder::PERMISSIONS), 'data');

        $supportRole = Role::findByName('support', RolesAndPermissionsSeeder::GUARD);

        $this->actingAs($superAdmin)
            ->putJson("/api/v1/admin/roles/{$supportRole->id}", [
                'permissions' => ['dashboard.view', 'orders.view'],
            ])
            ->assertOk()
            ->assertJsonPath('data.permissions', ['dashboard.view', 'orders.view']);

        $this->actingAs($superAdmin)
            ->putJson("/api/v1/admin/roles/{$supportRole->id}", [
                'permissions' => [],
            ])
            ->assertOk()
            ->assertJsonPath('data.permissions', []);

        $superAdminRole = Role::findByName('super-admin', RolesAndPermissionsSeeder::GUARD);

        $this->actingAs($superAdmin)
            ->putJson("/api/v1/admin/roles/{$superAdminRole->id}", [
                'permissions' => ['dashboard.view'],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['role']);
    }

    public function test_admin_user_seeder_skips_when_credentials_empty_and_seeds_when_configured(): void
    {
        config([
            'auth.admin.email' => '',
            'auth.admin.password' => '',
        ]);

        $this->seed(AdminUserSeeder::class);
        $this->assertDatabaseCount('users', 0);

        config([
            'auth.admin.email' => 'owner@shaghaf.test',
            'auth.admin.password' => 'OwnerPass123!',
        ]);

        $this->seed(AdminUserSeeder::class);

        $owner = User::where('email', 'owner@shaghaf.test')->first();
        $this->assertNotNull($owner);
        $this->assertTrue($owner->hasRole('super-admin'));
    }
}
