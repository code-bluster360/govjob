<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database. Every seeder is idempotent.
     */
    public function run(): void
    {
        $this->call([
            AdminSeeder::class,
            CategorySeeder::class,
            SettingSeeder::class,
            PaymentMethodSeeder::class,
        ]);

        // Demo teacher, courses and users for local development only
        if (app()->environment('local')) {
            $this->call(DemoSeeder::class);
        }
    }
}
