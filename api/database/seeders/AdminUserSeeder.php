<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Log;
use Spatie\Permission\Models\Role;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = config('auth.admin.email');
        $password = config('auth.admin.password');

        if (! is_string($email) || trim($email) === '' || ! is_string($password) || $password === '') {
            $message = 'AdminUserSeeder skipped: ADMIN_EMAIL or ADMIN_PASSWORD is empty.';
            $this->command?->warn($message);
            Log::warning($message);

            return;
        }

        $role = Role::findOrCreate('super-admin', RolesAndPermissionsSeeder::GUARD);

        $user = User::query()->firstOrNew(['email' => trim($email)]);
        $user->name = $user->exists ? $user->name : 'Super Admin';
        $user->password = $password;
        $user->email_verified_at ??= now();
        $user->save();

        if (! $user->hasRole($role)) {
            $user->assignRole($role);
        }
    }
}
