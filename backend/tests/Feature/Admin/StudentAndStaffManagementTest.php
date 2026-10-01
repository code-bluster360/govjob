<?php

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Category;
use App\Models\FreeVideo;
use App\Models\User;

it('allows admin and staff to list and view students', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student, 'name' => 'রাকিব হাসান']);

    // Admin can list
    $this->actingAs($admin)->getJson('/api/v1/admin/students?q=রাকিব')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.name', 'রাকিব হাসান');

    // Staff can view detail
    $this->actingAs($staff)->getJson("/api/v1/admin/students/{$student->id}")
        ->assertOk()
        ->assertJsonPath('data.name', 'রাকিব হাসান');
});

it('allows admin to block student and reset password, but forbids staff', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student, 'status' => UserStatus::Active]);

    // Staff cannot block
    $this->actingAs($staff)->postJson("/api/v1/admin/students/{$student->id}/block")
        ->assertForbidden();

    // Admin can block
    $res = $this->actingAs($admin)->postJson("/api/v1/admin/students/{$student->id}/block");
    $res->assertOk();
    expect($student->fresh()->status)->toBe(UserStatus::Blocked);

    // Staff cannot reset password
    $this->actingAs($staff)->postJson("/api/v1/admin/students/{$student->id}/reset-password", [
        'password' => 'newpassword123',
    ])->assertForbidden();

    // Admin can reset password
    $this->actingAs($admin)->postJson("/api/v1/admin/students/{$student->id}/reset-password", [
        'password' => 'newpassword123',
    ])->assertOk();
});

it('allows admin to manage staff accounts, but forbids staff from staff routes', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);

    // Staff is forbidden from staff endpoints
    $this->actingAs($staff)->getJson('/api/v1/admin/staff')->assertForbidden();

    // Admin can create a staff
    $createRes = $this->actingAs($admin)->postJson('/api/v1/admin/staff', [
        'name' => 'সাপোর্ট স্টাফ ১',
        'mobile' => '01700112233',
        'password' => 'staffSecret123',
    ]);
    $createRes->assertCreated()
        ->assertJsonPath('data.role', UserRole::Staff->value);

    $newStaffId = $createRes->json('data.id');

    // Admin can update staff
    $updateRes = $this->actingAs($admin)->putJson("/api/v1/admin/staff/{$newStaffId}", [
        'name' => 'সাপোর্ট স্টাফ আপডেটেড',
        'mobile' => '01700112233',
    ]);
    $updateRes->assertOk()
        ->assertJsonPath('data.name', 'সাপোর্ট স্টাফ আপডেটেড');

    // Admin can toggle status
    $toggleRes = $this->actingAs($admin)->postJson("/api/v1/admin/staff/{$newStaffId}/toggle-status");
    $toggleRes->assertOk();
    expect(User::find($newStaffId)->status)->toBe(UserStatus::Blocked);
});

it('allows admin to manage free videos and public to view them', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $category = Category::factory()->create();

    // Admin creates free video with YouTube URL
    $createRes = $this->actingAs($admin)->postJson('/api/v1/admin/free-videos', [
        'title' => 'বিসিএস প্রিলিমিনারি গণিত প্রস্তুতি',
        'category_id' => $category->id,
        'youtube_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'description' => 'গণিত শর্টকাট কৌশল',
        'is_published' => true,
    ]);

    $createRes->assertCreated()
        ->assertJsonPath('youtube_id', 'dQw4w9WgXcQ');

    $videoId = $createRes->json('id');

    // Public list
    $publicRes = $this->getJson('/api/v1/free-videos');
    $publicRes->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.youtube_id', 'dQw4w9WgXcQ');

    // Admin updates video
    $this->actingAs($admin)->putJson("/api/v1/admin/free-videos/{$videoId}", [
        'title' => 'বিসিএস প্রিলিমিনারি গণিত প্রস্তুতি (হালনাগাদ)',
    ])->assertOk();

    // Admin deletes video
    $this->actingAs($admin)->deleteJson("/api/v1/admin/free-videos/{$videoId}")
        ->assertNoContent();

    expect(FreeVideo::count())->toBe(0);
});

it('limits revenue visibility on dashboard to admins only', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);

    $adminRes = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard');
    $adminRes->assertOk();
    expect($adminRes->json('total_revenue'))->not->toBeNull();

    $staffRes = $this->actingAs($staff)->getJson('/api/v1/admin/dashboard');
    $staffRes->assertOk();
    expect($staffRes->json('total_revenue'))->toBeNull();
});
