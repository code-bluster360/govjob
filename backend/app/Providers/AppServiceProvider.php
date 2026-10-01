<?php

namespace App\Providers;

use App\Services\SettingsService;
use App\Support\Mobile;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(SettingsService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Single resources return the object directly; collections keep {data, links, meta}.
        JsonResource::withoutWrapping();

        // 5 login attempts per minute per mobile number + IP (architecture §7.1)
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(5)->by(
            (Mobile::normalize($request->input('mobile')) ?? 'invalid').'|'.$request->ip(),
        ));
    }
}
