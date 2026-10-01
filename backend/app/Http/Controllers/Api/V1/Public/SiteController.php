<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\PaymentMethod;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;

/**
 * Public site configuration: contact info, social links, active payment
 * method brands (strictly without receiving numbers), and footer categories (architecture §8).
 */
class SiteController extends Controller
{
    public function __invoke(SettingsService $settings): JsonResponse
    {
        $allSettings = $settings->all();

        $paymentMethods = PaymentMethod::query()
            ->active()
            ->ordered()
            ->get()
            ->map(fn (PaymentMethod $method) => [
                'id' => $method->id,
                'name' => $method->name,
                'slug' => $method->slug,
                'type' => $method->account_type?->value,
                'logo_url' => $method->logo_url,
            ]);

        $categories = Category::query()
            ->topLevel()
            ->active()
            ->ordered()
            ->limit(6)
            ->get(['id', 'name', 'slug']);

        return response()->json([
            'contact' => [
                'email' => $allSettings['contact.email'] ?? null,
                'phone' => $allSettings['contact.phone'] ?? null,
                'whatsapp' => $allSettings['contact.whatsapp'] ?? null,
                'address' => $allSettings['contact.address'] ?? null,
            ],
            'social' => [
                'facebook_page' => $allSettings['social.facebook_page'] ?? null,
                'youtube' => $allSettings['social.youtube'] ?? null,
            ],
            'payment_methods' => $paymentMethods,
            'footer_categories' => $categories,
            'sms_driver' => config('sms.driver'),
        ]);
    }
}
