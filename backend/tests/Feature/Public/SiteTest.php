<?php

use App\Models\Category;
use App\Models\PaymentMethod;

it('returns public site information without exposing sensitive payment numbers', function () {
    Category::factory()->create(['parent_id' => null, 'is_active' => true]);
    PaymentMethod::factory()->create([
        'name' => 'bKash',
        'account_number' => '01700000000',
        'is_active' => true,
    ]);

    $response = $this->getJson('/api/v1/site')->assertOk();

    $response->assertJsonStructure([
        'contact' => ['email', 'phone', 'whatsapp', 'address'],
        'social' => ['facebook_page', 'youtube'],
        'payment_methods' => [['id', 'name', 'slug', 'type', 'logo_url']],
        'footer_categories',
        'sms_driver',
    ]);

    // Critical security check: receiving account numbers must NEVER be in the public /site payload
    $content = $response->getContent();
    expect($content)->not->toContain('01700000000');
});
