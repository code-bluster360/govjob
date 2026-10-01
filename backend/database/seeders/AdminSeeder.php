<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use App\Support\Mobile;
use Illuminate\Database\Seeder;

/**
 * First admin account from ADMIN_MOBILE / ADMIN_PASSWORD / ADMIN_NAME.
 * An existing account keeps its password.
 */
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $mobile = Mobile::normalize(config('govjob.admin.mobile'));
        $password = config('govjob.admin.password');

        if ($mobile === null || blank($password)) {
            $this->command?->warn('ADMIN_MOBILE / ADMIN_PASSWORD not set or invalid: skipping the first admin account.');

            return;
        }

        $admin = User::query()->firstOrNew(['mobile' => $mobile]);

        if (! $admin->exists) {
            $admin->name = config('govjob.admin.name');
            $admin->password = $password;
            $admin->mobile_verified_at = now();
        }

        $admin->forceFill(['role' => UserRole::Admin, 'status' => UserStatus::Active])->save();
    }
}
