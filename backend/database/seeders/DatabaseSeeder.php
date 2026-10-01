<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the baseline every installation needs (first admin, core categories,
     * default settings and policies, inactive payment-method placeholders).
     * No demo content: courses, teachers and videos are created by the admin.
     * Every seeder is idempotent.
     */
    public function run(): void
    {
        $this->call([
            AdminSeeder::class,
            CategorySeeder::class,
            SettingSeeder::class,
            PaymentMethodSeeder::class,
        ]);
    }
}
