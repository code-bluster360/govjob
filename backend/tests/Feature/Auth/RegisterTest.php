<?php

use App\Enums\OtpPurpose;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\OtpRequest;
use App\Models\User;
use Illuminate\Support\Str;

beforeEach(fn () => $this->withHeader('Referer', 'http://localhost:5173/signup'));

function makeValidToken(string $mobile = '01711223344', OtpPurpose $purpose = OtpPurpose::Signup): string
{
    $plainToken = Str::random(64);
    OtpRequest::query()->create([
        'mobile' => $mobile,
        'purpose' => $purpose,
        'code_hash' => null,
        'attempts' => 0,
        'expires_at' => now()->addMinutes(5),
        'verified_at' => now(),
        'token_hash' => hash('sha256', $plainToken),
        'token_expires_at' => now()->addMinutes(30),
    ]);

    return $plainToken;
}

it('registers a new student and logs them in', function () {
    $category = Category::factory()->create(['parent_id' => null]);
    $token = makeValidToken('01711223344');

    $response = $this->postJson('/api/v1/auth/register', [
        'verification_token' => $token,
        'password' => 'secret1234',
        'password_confirmation' => 'secret1234',
        'name' => 'তানভীর হাসান',
        'age' => 25,
        'facebook_url' => 'https://facebook.com/tanvir.hasan',
        'preparing_for' => [$category->id],
    ])->assertCreated();

    $response->assertJsonPath('user.name', 'তানভীর হাসান')
        ->assertJsonPath('user.mobile', '01711223344')
        ->assertJsonPath('user.role', 'student')
        ->assertJsonPath('user.age', 25)
        ->assertJsonCount(1, 'user.preparing_for');

    $user = User::query()->where('mobile', '01711223344')->first();
    expect($user)->not->toBeNull()
        ->and($user->role)->toBe(UserRole::Student)
        ->and($user->mobile_verified_at)->not->toBeNull()
        ->and($user->preparations)->toHaveCount(1);

    $this->assertAuthenticatedAs($user);
});

it('refuses registration with an invalid or expired verification token', function () {
    $this->postJson('/api/v1/auth/register', [
        'verification_token' => 'invalid-token-here',
        'password' => 'secret1234',
        'password_confirmation' => 'secret1234',
        'name' => 'তানভীর হাসান',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.verification_token.0', __('auth.token_invalid'));
});

it('cannot reuse a consumed verification token', function () {
    $token = makeValidToken('01711223344');

    $payload = [
        'verification_token' => $token,
        'password' => 'secret1234',
        'password_confirmation' => 'secret1234',
        'name' => 'তানভীর হাসান',
    ];

    $this->postJson('/api/v1/auth/register', $payload)->assertCreated();

    // Replay attempt
    $this->postJson('/api/v1/auth/register', $payload)
        ->assertUnprocessable()
        ->assertJsonPath('errors.verification_token.0', __('auth.token_invalid'));
});
