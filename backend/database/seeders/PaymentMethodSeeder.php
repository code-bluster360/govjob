<?php

namespace Database\Seeders;

use App\Enums\PaymentAccountType;
use App\Models\PaymentMethod;
use Illuminate\Database\Seeder;

/**
 * bKash / Nagad / Rocket placeholders. They stay inactive until an admin enters
 * the real receiving number in Settings.
 */
class PaymentMethodSeeder extends Seeder
{
    private const METHODS = [
        ['bKash', 'বিকাশ অ্যাপ থেকে Send Money করুন এবং ট্রানজেকশন আইডি সংরক্ষণ করুন।'],
        ['Nagad', 'নগদ অ্যাপ থেকে Send Money করুন এবং ট্রানজেকশন আইডি সংরক্ষণ করুন।'],
        ['Rocket', 'রকেট অ্যাপ থেকে Send Money করুন এবং ট্রানজেকশন আইডি সংরক্ষণ করুন।'],
    ];

    public function run(): void
    {
        foreach (self::METHODS as $position => [$name, $instructions]) {
            PaymentMethod::query()->firstOrCreate(['name' => $name], [
                'account_number' => null,
                'account_type' => PaymentAccountType::Personal,
                'instructions' => $instructions,
                'is_active' => false,
                'sort_order' => $position,
            ]);
        }
    }
}
