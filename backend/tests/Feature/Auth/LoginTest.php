<?php

use App\Models\User;

// Requests from the SPA origin are stateful (session + CSRF), as in the browser
beforeEach(fn () => $this->withHeader('Referer', 'http://localhost:5173/login'));

it('logs in with a mobile number in any common format', function () {
    $user = User::factory()->create(['mobile' => '01712345678']);

    $this->postJson('/api/v1/auth/login', ['mobile' => '+880 1712-345678', 'password' => 'password'])
        ->assertOk()
        ->assertJsonPath('user.id', $user->id)
        ->assertJsonPath('user.role', 'student');

    $this->assertAuthenticatedAs($user);
    expect($user->refresh()->last_login_at)->not->toBeNull();
});

it('rejects a wrong password with a Bangla message', function () {
    User::factory()->create(['mobile' => '01712345678']);

    $this->postJson('/api/v1/auth/login', ['mobile' => '01712345678', 'password' => 'wrong-password'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.mobile.0', __('auth.failed'));

    $this->assertGuest();
});

it('validates the mobile number format', function () {
    $this->postJson('/api/v1/auth/login', ['mobile' => '12345', 'password' => 'password'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.mobile.0', __('validation.bd_mobile'));
});

it('refuses blocked accounts', function () {
    User::factory()->blocked()->create(['mobile' => '01712345678']);

    $this->postJson('/api/v1/auth/login', ['mobile' => '01712345678', 'password' => 'password'])
        ->assertForbidden()
        ->assertJsonPath('message', __('auth.blocked'));

    $this->assertGuest();
});

it('throttles repeated login attempts', function () {
    User::factory()->create(['mobile' => '01712345678']);

    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/v1/auth/login', ['mobile' => '01712345678', 'password' => 'wrong'])->assertUnprocessable();
    }

    $this->postJson('/api/v1/auth/login', ['mobile' => '01712345678', 'password' => 'password'])
        ->assertTooManyRequests()
        ->assertJsonPath('message', __('auth.too_many_requests'));
});

it('returns the current user, or null for guests', function () {
    $this->getJson('/api/v1/auth/me')->assertOk()->assertExactJson(['user' => null]);

    $user = User::factory()->create();

    $this->actingAs($user)->getJson('/api/v1/auth/me')
        ->assertOk()
        ->assertJsonPath('user.mobile', $user->mobile)
        ->assertJsonMissingPath('user.password');
});

it('logs out', function () {
    $this->actingAs(User::factory()->create())
        ->postJson('/api/v1/auth/logout')
        ->assertNoContent();

    $this->assertGuest('web');
});
