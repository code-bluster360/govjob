<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Cached key/value site settings (contact, social links, default form header ...).
 */
class SettingsService
{
    /** Keys an admin can edit in Settings. */
    public const KEYS = [
        'contact.email',
        'contact.phone',
        'contact.whatsapp',
        'contact.address',
        'social.facebook_page',
        'social.youtube',
        'checkout.default_form_header',
        'policy.privacy',
        'policy.terms',
        'policy.refund',
    ];

    private const CACHE_KEY = 'settings.all';

    /** @var array<string, mixed>|null */
    private ?array $loaded = null;

    public function get(string $key, mixed $default = null): mixed
    {
        return $this->all()[$key] ?? $default;
    }

    /**
     * @return array<string, mixed>
     */
    public function all(): array
    {
        return $this->loaded ??= Cache::rememberForever(
            self::CACHE_KEY,
            fn () => Setting::query()->pluck('value', 'key')->all(),
        );
    }

    /**
     * @param  array<string, mixed>  $values  keyed by setting key
     */
    public function put(array $values): void
    {
        DB::transaction(function () use ($values) {
            foreach ($values as $key => $value) {
                Setting::query()->updateOrCreate(['key' => $key], ['value' => $value]);
            }
        });

        Cache::forget(self::CACHE_KEY);
        $this->loaded = null;
    }
}
