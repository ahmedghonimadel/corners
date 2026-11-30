<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateRolePermissionsRequest;
use App\Http\Resources\Admin\RoleResource;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('roles.manage');

        $roles = Role::query()
            ->where('guard_name', RolesAndPermissionsSeeder::GUARD)
            ->with('permissions')
            ->orderBy('id')
            ->get();

        return RoleResource::collection($roles);
    }

    public function update(UpdateRolePermissionsRequest $request, Role $role): RoleResource
    {
        Gate::authorize('roles.manage');

        if ($role->name === 'super-admin') {
            throw ValidationException::withMessages([
                'role' => ['The super-admin role is immutable.'],
            ]);
        }

        /** @var list<string> $permissions */
        $permissions = array_values(array_unique($request->validated('permissions')));
        $role->syncPermissions($permissions);
        $role->unsetRelation('permissions');
        $role->load('permissions');

        return new RoleResource($role);
    }
}
