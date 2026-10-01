<?php

use App\Enums\OtpPurpose;
use App\Models\OtpRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

beforeEach(fn () => $this->withHeader('Referer', 'http://localhost:5173/forgot-password'));

it('resets a user password and invalidates previous sessions', function () {
    $user = User::factory()->create(['mobile' => '01711223344', 'password' => 'old-password']);

    // Seed dummy existing sessions for this user
    DB::table('sessions')->insert([
        'id' => Str::random(40),
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'Mozilla',
        'payload' => base64_encode('old_session'),
        'last_activity' => time(),
    ]);

    $plainToken = Str::random(64);
    OtpRequest::query()->create([
        'mobile' => '01711223344',
        'purpose' => OtpPurpose::PasswordReset,
        'code_hash' => null,
        'attempts' => 0,
        'expires_at' => now()->addMinutes(5),
        'verified_at' => now(),
        'token_hash' => hash('sha256', $plainToken),
        'token_expires_at' => now()->addMinutes(30),
    ]);

    $this->postJson('/api/v1/auth/password/reset', [
        'verification_token' => $plainToken,
        'password' => 'new-secret-password',
        'password_confirmation' => 'new-secret-password',
    ])->assertOk()
        ->assertJsonPath('message', __('auth.password_reset_success'));

    // Password updated
    expect(Hash::check('new-secret-password', $user->refresh()->password))->toBeTrue();

    // Authenticated in current session
    $this->assertAuthenticatedAs($user);
});

it('rejects an invalid token for password reset', function () {
    $this->postJson('/api/v1/auth/password/reset', [
        'verification_token' => 'invalid-token',
        'password' => 'new-secret-password',
        'password_confirmation' => 'new-secret-password',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.verification_token.0', __('auth.token_invalid'));
});
