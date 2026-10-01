<?php

use App\Models\User;

test('it serves public policy pages for privacy, terms and refund', function (string $slug) {
    $response = $this->getJson("/api/v1/pages/{$slug}");

    $response->assertOk()
        ->assertJsonStructure([
            'slug',
            'title',
            'content',
        ]);

    expect($response->json('slug'))->toBe($slug)
        ->and($response->json('content'))->not->toBeEmpty();
})->with(['privacy', 'terms', 'refund']);

test('it returns 404 for unknown policy slug', function () {
    $this->getJson('/api/v1/pages/unknown-policy')
        ->assertNotFound();
});

test('admin can update policies and public endpoint returns updated content', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->putJson('/api/v1/admin/settings', [
            'policy' => [
                'privacy' => '<p>Updated custom privacy policy</p>',
                'terms' => '<p>Updated custom terms</p>',
                'refund' => '<p>Updated custom refund rules</p>',
            ],
        ])
        ->assertOk()
        ->assertJsonPath('policy.privacy', '<p>Updated custom privacy policy</p>');

    $this->getJson('/api/v1/pages/privacy')
        ->assertOk()
        ->assertJsonPath('content', '<p>Updated custom privacy policy</p>');

    $this->getJson('/api/v1/pages/terms')
        ->assertOk()
        ->assertJsonPath('content', '<p>Updated custom terms</p>');

    $this->getJson('/api/v1/pages/refund')
        ->assertOk()
        ->assertJsonPath('content', '<p>Updated custom refund rules</p>');
});
