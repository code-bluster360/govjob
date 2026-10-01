<?php

use App\Models\User;

dataset('admin catalog endpoints', [
    'list categories' => ['get', '/api/v1/admin/categories'],
    'create category' => ['post', '/api/v1/admin/categories'],
    'list teachers' => ['get', '/api/v1/admin/teachers'],
    'list courses' => ['get', '/api/v1/admin/courses'],
    'create course' => ['post', '/api/v1/admin/courses'],
    'list payment methods' => ['get', '/api/v1/admin/payment-methods'],
    'read settings' => ['get', '/api/v1/admin/settings'],
    'update settings' => ['put', '/api/v1/admin/settings'],
]);

it('requires login', function (string $method, string $uri) {
    $this->json($method, $uri)
        ->assertUnauthorized()
        ->assertJsonPath('message', __('auth.unauthenticated'));
})->with('admin catalog endpoints');

it('forbids students', function (string $method, string $uri) {
    $this->actingAs(User::factory()->create())
        ->json($method, $uri)
        ->assertForbidden()
        ->assertJsonPath('message', __('auth.forbidden'));
})->with('admin catalog endpoints');

it('forbids staff from catalog management', function (string $method, string $uri) {
    $this->actingAs(User::factory()->staff()->create())
        ->json($method, $uri)
        ->assertForbidden();
})->with('admin catalog endpoints');

it('forbids blocked admins', function () {
    $this->actingAs(User::factory()->admin()->blocked()->create())
        ->getJson('/api/v1/admin/courses')
        ->assertForbidden()
        ->assertJsonPath('message', __('auth.blocked'));
});

it('lets admins in', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->getJson('/api/v1/admin/courses')
        ->assertOk();
});
