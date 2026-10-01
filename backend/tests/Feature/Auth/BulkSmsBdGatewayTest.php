<?php

use App\Enums\OtpPurpose;
use App\Models\OtpRequest;
use App\Services\Sms\BulkSmsBdGateway;
use App\Support\Mobile;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

it('sends SMS via BulkSMSBD with required payload and handles success', function () {
    Http::fake([
        'https://bulksmsbd.net/api/smsapi*' => Http::response([
            'response_code' => 202,
            'success_message' => 'SMS Submitted Successfully',
            'message_id' => 12345678,
        ], 200),
    ]);

    $gateway = new BulkSmsBdGateway(
        apiKey: 'test-api-key',
        senderId: '8809617618840',
        url: 'https://bulksmsbd.net/api/smsapi',
        type: 'text'
    );

    $gateway->send('01711223344', 'আপনার GovJob ভেরিফিকেশন কোড হলো 123456');

    Http::assertSent(function (Request $request) {
        return $request->url() === 'https://bulksmsbd.net/api/smsapi'
            && $request['api_key'] === 'test-api-key'
            && $request['senderid'] === '8809617618840'
            && $request['number'] === '8801711223344'
            && $request['type'] === 'text'
            && str_contains($request['message'], '123456');
    });
});

it('throws ValidationException when BulkSMSBD returns non-202 response code', function () {
    Http::fake([
        'https://bulksmsbd.net/api/smsapi*' => Http::response([
            'response_code' => 1032,
            'error_message' => 'Your ip 103.78.226.100 not Whitelisted. Please whitelist ip from Phonebook',
        ], 200),
    ]);

    $gateway = new BulkSmsBdGateway(
        apiKey: 'test-api-key',
        senderId: '8809617618840',
        url: 'https://bulksmsbd.net/api/smsapi',
        type: 'text'
    );

    expect(fn () => $gateway->send('01711223344', 'test message'))
        ->toThrow(ValidationException::class);
});

it('throws ValidationException when BulkSMSBD HTTP request fails', function () {
    Http::fake([
        'https://bulksmsbd.net/api/smsapi*' => Http::response('Server Error', 500),
    ]);

    $gateway = new BulkSmsBdGateway;

    expect(fn () => $gateway->send('01711223344', 'test message'))
        ->toThrow(ValidationException::class);
});

it('integrates BulkSMSBD gateway with live OTP authentication flow', function () {
    Config::set('sms.driver', 'bulksmsbd');
    Config::set('sms.bulksmsbd.api_key', 'test-key');
    Config::set('sms.bulksmsbd.sender_id', '8809617618840');

    Http::fake([
        'https://bulksmsbd.net/api/smsapi*' => Http::response([
            'response_code' => 202,
            'success_message' => 'SMS Submitted Successfully',
        ], 200),
    ]);

    // Send OTP request through API endpoint
    $response = $this->withHeader('Referer', 'http://localhost:5173/signup')
        ->postJson('/api/v1/auth/otp/send', [
            'mobile' => '01711223344',
            'purpose' => 'signup',
        ])
        ->assertOk();

    $response->assertJsonPath('message', __('auth.otp_sent'));

    // Verify OTP record exists and code_hash is set (NOT null, unlike bypass)
    $otp = OtpRequest::query()
        ->where('mobile', '01711223344')
        ->where('purpose', OtpPurpose::Signup)
        ->first();

    expect($otp)->not->toBeNull()
        ->and($otp->code_hash)->not->toBeNull();

    // Verify SMS was sent with 6-digit code
    Http::assertSent(function (Request $request) use ($otp) {
        preg_match('/(\d{6})/', $request['message'], $matches);
        $extractedCode = $matches[1] ?? null;

        return $extractedCode !== null && Hash::check($extractedCode, $otp->code_hash);
    });
});

it('verifies OTP submitted with Bangla digits', function () {
    Config::set('sms.driver', 'bulksmsbd');

    // Create OTP request with a known hash
    $otp = OtpRequest::query()->create([
        'mobile' => '01711223344',
        'purpose' => OtpPurpose::Signup,
        'code_hash' => Hash::make('123456'),
        'attempts' => 0,
        'expires_at' => now()->addMinutes(5),
    ]);

    // Verify using Bangla digits: ১২৩৪৫৬
    $response = $this->withHeader('Referer', 'http://localhost:5173/signup')
        ->postJson('/api/v1/auth/otp/verify', [
            'mobile' => '01711223344',
            'code' => '১২৩৪৫৬',
            'purpose' => 'signup',
        ])
        ->assertOk();

    $token = $response->json('verification_token');
    expect($token)->toBeString()->toHaveLength(64);

    $otp->refresh();
    expect($otp->verified_at)->not->toBeNull()
        ->and($otp->token_hash)->toBe(hash('sha256', $token));
});

it('normalizes Mobile::toLatinDigits correctly', function () {
    expect(Mobile::toLatinDigits('০১২৩৪৫৬৭৮৯'))->toBe('0123456789')
        ->and(Mobile::toLatinDigits('১২৩৪৫৬'))->toBe('123456')
        ->and(Mobile::toLatinDigits('abc123xyz'))->toBe('abc123xyz');
});
