<?php

namespace App\Providers;

use App\Services\EnrollmentService;
use App\Services\OtpService;
use App\Services\SettingsService;
use App\Services\Sms\BulkSmsBdGateway;
use App\Services\Sms\BypassGateway;
use App\Services\Sms\LogGateway;
use App\Services\Sms\SmsGateway;
use App\Support\Mobile;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Log;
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

        $this->app->singleton(SmsGateway::class, function () {
            return match (config('sms.driver')) {
                'log' => new LogGateway,
                'bulksmsbd' => new BulkSmsBdGateway,
                default => new BypassGateway,
            };
        });

        $this->app->singleton(OtpService::class);
        $this->app->singleton(EnrollmentService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Single resources return the object directly; collections keep {data, links, meta}.
        JsonResource::withoutWrapping();

        // Safety warning if bypass is active in production (architecture §7.4)
        if ($this->app->isProduction() && config('sms.driver') === 'bypass') {
            Log::critical('SMS_DRIVER is set to "bypass" in production. Any 6-digit OTP code will be accepted!');
        }

        // 5 login attempts per minute per mobile number + IP (architecture §7.1)
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(5)->by(
            (Mobile::normalize($request->input('mobile')) ?? 'invalid').'|'.$request->ip(),
        ));

        // OTP send limits: 5/hour per mobile, 20/hour per IP (architecture §7.2)
        RateLimiter::for('otp.send', function (Request $request) {
            $mobile = Mobile::normalize($request->input('mobile')) ?? 'invalid';

            return [
                Limit::perHour(5)->by('otp_mobile:'.$mobile),
                Limit::perHour(20)->by('otp_ip:'.$request->ip()),
            ];
        });

        // OTP verify limit: 10 per minute per mobile + IP
        RateLimiter::for('otp.verify', function (Request $request) {
            $mobile = Mobile::normalize($request->input('mobile')) ?? 'invalid';

            return Limit::perMinute(10)->by('otp_verify:'.$mobile.'|'.$request->ip());
        });

        // Registration limit: 10 per hour per IP
        RateLimiter::for('register', fn (Request $request) => Limit::perHour(10)->by($request->ip()));

        // Payment submission limit: scoped per course so a student can buy multiple courses
        RateLimiter::for('payments.submit', function (Request $request) {
            $userOrIp = $request->user()?->id ?? $request->ip();
            $slug = (string) $request->route('slug');

            return [
                // Per-course limit: allow up to 10 submissions per minute per course
                Limit::perMinute(10)->by('payments:'.$slug.':'.$userOrIp),
                // Abuse protection: allow up to 30 submissions per hour across all courses
                Limit::perHour(30)->by('payments:all:'.$userOrIp),
            ];
        });
    }
}
