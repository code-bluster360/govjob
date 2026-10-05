<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Demo admin and student accounts for local development only. Not part of
 * DatabaseSeeder, so production seeding never creates them. Run with:
 *   make artisan c="db:seed --class=DemoAccountsSeeder"
 * Re-running resets both accounts to the values below.
 */
class DemoAccountsSeeder extends Seeder
{
    private const PASSWORD = 'password';

    private const ACCOUNTS = [
        ['mobile' => '01711111111', 'name' => 'Demo Admin', 'role' => UserRole::Admin],
        ['mobile' => '01722222222', 'name' => 'Demo Student', 'role' => UserRole::Student],
    ];

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('DemoAccountsSeeder refuses to run in production.');

            return;
        }

        foreach (self::ACCOUNTS as $account) {
            $user = User::query()->firstOrNew(['mobile' => $account['mobile']]);
            $user->name = $account['name'];
            $user->password = self::PASSWORD;
            $user->mobile_verified_at ??= now();
            $user->forceFill(['role' => $account['role'], 'status' => UserStatus::Active])->save();
        }
    }
}
