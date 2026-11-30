<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\HomeSection;
use App\Models\User;

class HomeSectionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('home.update');
    }

    public function view(User $user, HomeSection $homeSection): bool
    {
        return $user->can('home.update');
    }

    public function update(User $user, HomeSection $homeSection): bool
    {
        return $user->can('home.update');
    }

    public function reorder(User $user): bool
    {
        return $user->can('home.update');
    }
}
