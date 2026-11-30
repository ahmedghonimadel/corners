<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Menu;
use App\Models\User;

class MenuPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('menus.update');
    }

    public function view(User $user, Menu $menu): bool
    {
        return $user->can('menus.update');
    }

    public function update(User $user, Menu $menu): bool
    {
        return $user->can('menus.update');
    }
}
