<?php

use App\Enums\OtpPurpose;
use App\Models\OtpRequest;
use App\Models\User;
use App\Services\OtpService;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;

beforeEach(fn () => $this->withHeader('Referer', 'http://localhost:5173/signup'));

it('sends an OTP for signup', function () {
    $response = $this->postJson('/api/v1/auth/otp/send', [
        'mobile' => '01711223344',
        'purpose' => 'signup',
    ])->assertOk();

    $response->assertJsonPath('message', __('auth.otp_sent'));
    expect(OtpRequest::query()->where('mobile', '01711223344')->where('purpose', OtpPurpose::Signup)->exists())->toBeTrue();
});

it('refuses signup OTP if the mobile number is already registered', function () {
    User::factory()->create(['mobile' => '01711223344']);

    $this->postJson('/api/v1/auth/otp/send', [
        'mobile' => '01711223344',
        'purpose' => 'signup',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.mobile.0', __('auth.mobile_already_registered'));
});

it('sends an OTP for password reset if the account exists', function () {
    User::factory()->create(['mobile' => '01711223344']);

    $this->postJson('/api/v1/auth/otp/send', [
        'mobile' => '01711223344',
        'purpose' => 'password_reset',
    ])->assertOk()
        ->assertJsonPath('message', __('auth.otp_sent'));

    expect(OtpRequest::query()->where('mobile', '01711223344')->where('purpose', OtpPurpose::PasswordReset)->exists())->toBeTrue();
});

it('refuses password reset OTP if the mobile number is not registered', function () {
    $this->postJson('/api/v1/auth/otp/send', [
        'mobile' => '01711223344',
        'purpose' => 'password_reset',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.mobile.0', __('auth.mobile_not_registered'));
});

it('enforces a 60-second cooldown between OTP sends for the same mobile', function () {
    $this->postJson('/api/v1/auth/otp/send', [
        'mobile' => '01711223344',
        'purpose' => 'signup',
    ])->assertOk();

    $this->postJson('/api/v1/auth/otp/send', [
        'mobile' => '01711223344',
        'purpose' => 'signup',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['mobile']);
});

it('verifies any 6-digit OTP in bypass mode and returns a verification token', function () {
    Config::set('sms.driver', 'bypass');

    // Create an unverified OTP request
    app(OtpService::class)->send('01711223344', 'signup');

    $response = $this->postJson('/api/v1/auth/otp/verify', [
        'mobile' => '01711223344',
        'code' => '123456',
        'purpose' => 'signup',
    ])->assertOk();

    $token = $response->json('verification_token');
    expect($token)->toBeString()->toHaveLength(64);

    $otp = OtpRequest::query()->where('mobile', '01711223344')->first();
    expect($otp->verified_at)->not->toBeNull()
        ->and($otp->token_hash)->toBe(hash('sha256', $token));
});

it('rejects invalid OTP code length in bypass mode', function () {
    Config::set('sms.driver', 'bypass');
    app(OtpService::class)->send('01711223344', 'signup');

    $this->postJson('/api/v1/auth/otp/verify', [
        'mobile' => '01711223344',
        'code' => '1234',
        'purpose' => 'signup',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.code.0', __('auth.otp_invalid'));
});

it('verifies the real OTP in log/live driver mode', function () {
    Config::set('sms.driver', 'log');

    // Create OTP request with a known hash
    OtpRequest::query()->create([
        'mobile' => '01711223344',
        'purpose' => OtpPurpose::Signup,
        'code_hash' => Hash::make('654321'),
        'attempts' => 0,
        'expires_at' => now()->addMinutes(5),
    ]);

    // Wrong code
    $this->postJson('/api/v1/auth/otp/verify', [
        'mobile' => '01711223344',
        'code' => '111111',
        'purpose' => 'signup',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.code.0', __('auth.otp_invalid'));

    // Correct code
    $response = $this->postJson('/api/v1/auth/otp/verify', [
        'mobile' => '01711223344',
        'code' => '654321',
        'purpose' => 'signup',
    ])->assertOk();

    expect($response->json('verification_token'))->toBeString()->toHaveLength(64);
});

it('rejects expired OTP requests', function () {
    OtpRequest::query()->create([
        'mobile' => '01711223344',
        'purpose' => OtpPurpose::Signup,
        'code_hash' => null,
        'attempts' => 0,
        'expires_at' => now()->subMinute(),
    ]);

    $this->postJson('/api/v1/auth/otp/verify', [
        'mobile' => '01711223344',
        'code' => '123456',
        'purpose' => 'signup',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.code.0', __('auth.otp_expired'));
});
