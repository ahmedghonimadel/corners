<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\UserController;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RbacAccessControlTest extends TestCase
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

    public function test_guest_receives_401_on_admin_routes(): void
    {
        $user = User::factory()->create();
        $role = Role::findByName('customer', RolesAndPermissionsSeeder::GUARD);

        $this->getJson('/api/v1/admin/users')->assertUnauthorized();
        $this->getJson("/api/v1/admin/users/{$user->id}")->assertUnauthorized();
        $this->putJson("/api/v1/admin/users/{$user->id}", ['roles' => ['customer']])->assertUnauthorized();
        $this->getJson('/api/v1/admin/roles')->assertUnauthorized();
        $this->putJson("/api/v1/admin/roles/{$role->id}", ['permissions' => []])->assertUnauthorized();
        $this->getJson('/api/v1/admin/permissions')->assertUnauthorized();
    }

    public function test_customer_receives_403_on_admin_routes(): void
    {
        $customer = User::factory()->create();
        $customer->assignRole('customer');

        $role = Role::findByName('customer', RolesAndPermissionsSeeder::GUARD);

        $this->actingAs($customer)->getJson('/api/v1/admin/users')->assertForbidden();
        $this->actingAs($customer)->getJson("/api/v1/admin/users/{$customer->id}")->assertForbidden();
        $this->actingAs($customer)->putJson("/api/v1/admin/users/{$customer->id}", ['roles' => ['admin']])->assertForbidden();
        $this->actingAs($customer)->getJson('/api/v1/admin/roles')->assertForbidden();
        $this->actingAs($customer)->putJson("/api/v1/admin/roles/{$role->id}", ['permissions' => ['users.view']])->assertForbidden();
        $this->actingAs($customer)->getJson('/api/v1/admin/permissions')->assertForbidden();
    }

    public function test_permission_matrix_per_role_matches_plan(): void
    {
        foreach (RolesAndPermissionsSeeder::ROLE_PERMISSIONS as $roleName => $expectedPermissions) {
            $user = User::factory()->create();
            $user->assignRole($roleName);

            foreach (RolesAndPermissionsSeeder::PERMISSIONS as $permission) {
                $expected = $roleName === 'super-admin' || in_array($permission, $expectedPermissions, true);

                $this->assertSame(
                    $expected,
                    $user->can($permission),
                    "Role [{$roleName}] permission [{$permission}] mismatch.",
                );
            }
        }
    }

    public function test_super_admin_bypasses_all_gates_via_gate_before(): void
    {
        Gate::define('arbitrary-admin-ability', static fn (): bool => false);

        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('super-admin');

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->assertTrue($superAdmin->can('arbitrary-admin-ability'));
        $this->assertFalse($admin->can('arbitrary-admin-ability'));
    }
}
