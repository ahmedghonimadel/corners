<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Spatie\Permission\PermissionRegistrar;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->resource->loadMissing(['roles.permissions', 'permissions']);

        $roles = $this->getRoleNames()->values()->all();

        $permissions = in_array('super-admin', $roles, true)
            ? app(PermissionRegistrar::class)
                ->getPermissions()
                ->where('guard_name', 'web')
                ->pluck('name')
                ->values()
                ->all()
            : $this->getAllPermissions()
                ->pluck('name')
                ->values()
                ->all();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => array_key_exists('phone', $this->resource->getAttributes()) ? $this->phone : null,
            'roles' => $roles,
            'permissions' => $permissions,
        ];
    }
}
