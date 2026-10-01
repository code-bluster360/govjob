<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SettingsRequest;
use App\Services\HtmlSanitizer;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

/**
 * Site settings as nested JSON: {"contact": {"email": ...}, "social": {...}, "checkout": {...}}.
 */
class SettingController extends Controller
{
    public function __construct(private readonly SettingsService $settings) {}

    public function show(): JsonResponse
    {
        return response()->json($this->nested());
    }

    public function update(SettingsRequest $request, HtmlSanitizer $html): JsonResponse
    {
        $values = [];

        foreach (SettingsService::KEYS as $key) {
            if ($request->has($key)) {
                $values[$key] = $request->input($key);
            }
        }

        if (array_key_exists('checkout.default_form_header', $values)) {
            $values['checkout.default_form_header'] = $html->formHeader($values['checkout.default_form_header']);
        }

        foreach (['policy.privacy', 'policy.terms', 'policy.refund'] as $policyKey) {
            if (array_key_exists($policyKey, $values)) {
                $values[$policyKey] = $html->rich($values[$policyKey]);
            }
        }

        $this->settings->put($values);

        return response()->json($this->nested());
    }

    /**
     * @return array<string, mixed>
     */
    private function nested(): array
    {
        $all = $this->settings->all();
        $nested = [];

        foreach (SettingsService::KEYS as $key) {
            Arr::set($nested, $key, $all[$key] ?? null);
        }

        return $nested;
    }
}
