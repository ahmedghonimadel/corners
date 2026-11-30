<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\PermissionResource;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Spatie\Permission\Models\Permission;

class PermissionController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('roles.manage');

        $permissions = Permission::query()
            ->where('guard_name', RolesAndPermissionsSeeder::GUARD)
            ->orderBy('name')
            ->get();

        return PermissionResource::collection($permissions);
    }
}
