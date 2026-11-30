<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateUserRolesRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('users.view');

        $search = trim((string) $request->query('search', $request->query('q', '')));
        $role = trim((string) $request->query('role', ''));
        $perPage = min(max($request->integer('per_page', 15), 1), 100);

        $users = User::query()
            ->with(['roles.permissions', 'permissions'])
            ->when($search !== '', function ($query) use ($search): void {
                $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
                $pattern = "%{$escaped}%";

                $query->where(function ($subQuery) use ($pattern): void {
                    $subQuery->where('name', 'like', $pattern)
                        ->orWhere('email', 'like', $pattern)
                        ->orWhere('phone', 'like', $pattern);
                });
            })
            ->when($role !== '', fn ($query) => $query->whereHas(
                'roles',
                static fn ($roleQuery) => $roleQuery
                    ->where('name', $role)
                    ->where('guard_name', RolesAndPermissionsSeeder::GUARD),
            ))
            ->latest('id')
            ->paginate($perPage);

        return UserResource::collection($users);
    }

    public function show(User $user): UserResource
    {
        Gate::authorize('users.view');

        $user->loadMissing(['roles.permissions', 'permissions']);

        return new UserResource($user);
    }

    public function update(UpdateUserRolesRequest $request, User $user): UserResource
    {
        Gate::authorize('users.update');

        /** @var list<string> $roles */
        $roles = array_values(array_unique($request->validated('roles')));
        $actingUser = $request->user();

        if ($actingUser !== null && ! $actingUser->hasRole('super-admin')) {
            if ($user->hasRole('super-admin') || in_array('super-admin', $roles, true)) {
                abort(403, 'Only a super-admin can modify the super-admin role.');
            }
        }

        if ($actingUser !== null
            && $actingUser->is($user)
            && $actingUser->hasRole('super-admin')
            && ! in_array('super-admin', $roles, true)
        ) {
            throw ValidationException::withMessages([
                'roles' => ['You cannot remove your own super-admin role.'],
            ]);
        }

        $user->syncRoles($roles);
        $user->unsetRelation('roles')->unsetRelation('permissions');
        $user->load(['roles.permissions', 'permissions']);

        return new UserResource($user);
    }
}
