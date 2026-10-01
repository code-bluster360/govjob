<?php

namespace Database\Seeders;

use App\Models\Setting;
use App\Services\SettingsService;
use Illuminate\Database\Seeder;

/**
 * Default site settings. Only missing keys are written, so admin edits survive re-seeding.
 */
class SettingSeeder extends Seeder
{
    public function run(SettingsService $settings): void
    {
        $defaults = [
            'contact.email' => 'monirbuetbd@gmail.com',
            'checkout.default_form_header' => '<p>নিচের যেকোনো একটি নম্বরে কোর্স ফি <strong>Send Money</strong> করুন, '
                .'তারপর ট্রানজেকশন আইডি ও স্ক্রিনশটসহ ফর্মটি জমা দিন। '
                .'আমাদের টিম পেমেন্ট যাচাই করে আপনার ভর্তি নিশ্চিত করবে।</p>',
        ];

        $existing = Setting::query()->pluck('key')->all();
        $missing = array_diff_key($defaults, array_flip($existing));

        if ($missing !== []) {
            $settings->put($missing);
        }
    }
}
