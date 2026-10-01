<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

/**
 * Core exam categories (also the signup "preparing for" options).
 * Existing categories are left as the admin edited them.
 */
class CategorySeeder extends Seeder
{
    private const CORE = [
        ['bcs', 'বিসিএস'],
        ['bangladesh-bank', 'বাংলাদেশ ব্যাংক'],
        ['bpsc', 'বিপিএসসি'],
        ['govt-banks', 'সরকারি ব্যাংক'],
        ['ntrca', 'এনটিআরসিএ'],
        ['primary-teachers', 'প্রাথমিক শিক্ষক'],
        ['primary-head-teachers', 'প্রাথমিক প্রধান শিক্ষক'],
        ['other-govt-jobs', 'অন্যান্য সরকারি চাকরি'],
    ];

    public function run(): void
    {
        foreach (self::CORE as $position => [$slug, $name]) {
            Category::query()->firstOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'sort_order' => $position, 'is_active' => true],
            );
        }
    }
}
