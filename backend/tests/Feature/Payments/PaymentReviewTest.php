<?php

use App\Enums\EnrollmentSource;
use App\Enums\ResponseStatus;
use App\Enums\ReviewAction;
use App\Enums\UserRole;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FormResponse;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
});

it('allows staff and admin to list form responses with filters', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $course = Course::factory()->create();

    FormResponse::factory()->create([
        'course_id' => $course->id,
        'status' => ResponseStatus::Pending,
        'transaction_id' => 'SEARCH_TXN_123',
    ]);

    // Admin access
    $this->actingAs($admin)->getJson('/api/v1/admin/form-responses?q=SEARCH_TXN')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.transaction_id', 'SEARCH_TXN_123');

    // Staff access
    $this->actingAs($staff)->getJson('/api/v1/admin/form-responses?status=pending')
        ->assertOk()
        ->assertJsonCount(1, 'data');
});

it('allows staff to view response detail and download screenshot securely', function () {
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student]);

    Storage::disk('local')->put('payments/2026/10/proof.jpg', 'fake-image-binary');

    $response = FormResponse::factory()->create([
        'user_id' => $student->id,
        'screenshot_path' => 'payments/2026/10/proof.jpg',
    ]);

    $detail = $this->actingAs($staff)->getJson("/api/v1/admin/form-responses/{$response->id}");
    $detail->assertOk()
        ->assertJsonPath('data.id', $response->id);

    $stream = $this->actingAs($staff)->get("/api/v1/admin/form-responses/{$response->id}/screenshot");
    $stream->assertOk();

    // Student must be forbidden
    $this->actingAs($student)->get("/api/v1/admin/form-responses/{$response->id}/screenshot")
        ->assertForbidden();
});

it('allows staff to correct amount with a mandatory reason', function () {
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $response = FormResponse::factory()->create([
        'amount' => 1000,
        'expected_amount' => 1200,
        'status' => ResponseStatus::Pending,
    ]);

    $res = $this->actingAs($staff)->patchJson("/api/v1/admin/form-responses/{$response->id}/amount", [
        'amount' => 1200,
        'reason' => 'শিক্ষার্থী ২০০ টাকা কম ঘোষণা করেছিলেন, স্ক্রিনশটে ১২০০ টাকা পাওয়া গেছে।',
    ]);

    $res->assertOk();
    expect($response->fresh()->amount)->toBe(1200);

    // Verify audit event
    $events = $this->actingAs($staff)->getJson("/api/v1/admin/form-responses/{$response->id}/review-events");
    $events->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.action', ReviewAction::CorrectAmount->value);
});

it('allows staff to approve a submission, which enrolls the student', function () {
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student]);
    $course = Course::factory()->create(['price' => 1500]);

    $formResponse = FormResponse::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'payment_form_id' => $course->paymentForm->id,
        'amount' => 1500,
        'expected_amount' => 1500,
        'status' => ResponseStatus::Pending,
    ]);

    $res = $this->actingAs($staff)->postJson("/api/v1/admin/form-responses/{$formResponse->id}/approve");

    $res->assertOk();
    expect($formResponse->fresh()->status)->toBe(ResponseStatus::Approved)
        ->and($formResponse->fresh()->reviewed_by)->toBe($staff->id);

    // Check enrollment created
    $enrollment = Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->firstOrFail();
    expect($enrollment->paid_amount)->toBe(1500)
        ->and($enrollment->source)->toBe(EnrollmentSource::Payment)
        ->and($enrollment->form_response_id)->toBe($formResponse->id);
});

it('allows staff to reject a submission with reason, without enrolling the student', function () {
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student]);
    $course = Course::factory()->create(['price' => 1500]);

    $formResponse = FormResponse::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'payment_form_id' => $course->paymentForm->id,
        'status' => ResponseStatus::Pending,
    ]);

    $res = $this->actingAs($staff)->postJson("/api/v1/admin/form-responses/{$formResponse->id}/reject", [
        'reason' => 'ভুল ট্রানজেকশন আইডি এবং স্ক্রিনশট অস্পষ্ট।',
    ]);

    $res->assertOk();
    expect($formResponse->fresh()->status)->toBe(ResponseStatus::Rejected)
        ->and($formResponse->fresh()->rejection_reason)->toBe('ভুল ট্রানজেকশন আইডি এবং স্ক্রিনশট অস্পষ্ট।');

    // No enrollment created
    expect(Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->exists())->toBeFalse();
});

it('forbids staff from unapproving, but allows admin to unapprove an approved submission', function () {
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $student = User::factory()->create(['role' => UserRole::Student]);
    $course = Course::factory()->create(['price' => 1500]);

    $formResponse = FormResponse::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'payment_form_id' => $course->paymentForm->id,
        'amount' => 1500,
        'expected_amount' => 1500,
        'status' => ResponseStatus::Approved,
        'reviewed_by' => $staff->id,
        'reviewed_at' => now(),
    ]);

    Enrollment::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'form_response_id' => $formResponse->id,
        'paid_amount' => 1500,
        'source' => EnrollmentSource::Payment,
    ]);

    // Staff cannot unapprove
    $this->actingAs($staff)->postJson("/api/v1/admin/form-responses/{$formResponse->id}/unapprove")
        ->assertForbidden();

    // Admin can unapprove
    $res = $this->actingAs($admin)->postJson("/api/v1/admin/form-responses/{$formResponse->id}/unapprove");
    $res->assertOk();

    expect($formResponse->fresh()->status)->toBe(ResponseStatus::Pending);

    // Enrollment must be removed
    expect(Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->exists())->toBeFalse();
});

it('allows toggling fb_joined status on an enrollment', function () {
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $enrollment = Enrollment::factory()->create(['fb_joined' => false]);

    $res = $this->actingAs($staff)->patchJson("/api/v1/admin/enrollments/{$enrollment->id}/fb-joined", [
        'fb_joined' => true,
    ]);

    $res->assertOk();
    expect($enrollment->fresh()->fb_joined)->toBeTrue();
});

it('allows admin to manually enroll a student with cash/offline payment', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student]);
    $course = Course::factory()->create(['price' => 2000]);

    // Staff cannot manually enroll
    $this->actingAs($staff)->postJson("/api/v1/admin/students/{$student->id}/enrollments", [
        'course_id' => $course->id,
        'paid_amount' => 2000,
        'note' => 'অফিসে সরাসরি ক্যাশ পরিশোধ',
    ])->assertForbidden();

    // Admin can manually enroll
    $res = $this->actingAs($admin)->postJson("/api/v1/admin/students/{$student->id}/enrollments", [
        'course_id' => $course->id,
        'paid_amount' => 2000,
        'note' => 'অফিসে সরাসরি ক্যাশ পরিশোধ',
    ]);

    $res->assertCreated();
    $enrollment = Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->firstOrFail();
    expect($enrollment->source)->toBe(EnrollmentSource::Manual)
        ->and($enrollment->paid_amount)->toBe(2000);
});

it('generates an enrollment report with CSV stream with UTF-8 BOM for admins', function () {
    $admin = User::factory()->create(['role' => UserRole::Admin]);
    $staff = User::factory()->create(['role' => UserRole::Staff]);
    $student = User::factory()->create(['role' => UserRole::Student, 'name' => 'কামাল হোসেন']);
    $course = Course::factory()->create(['title' => 'বিসিএস প্রিলি কোর্স']);

    Enrollment::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'paid_amount' => 2500,
        'source' => EnrollmentSource::Manual,
    ]);

    // Staff forbidden
    $this->actingAs($staff)->getJson('/api/v1/admin/reports/enrollments')->assertForbidden();

    // Admin JSON summary
    $jsonRes = $this->actingAs($admin)->getJson('/api/v1/admin/reports/enrollments');
    $jsonRes->assertOk()
        ->assertJsonPath('total_amount', 2500)
        ->assertJsonPath('total_count', 1);

    // Admin CSV stream with UTF-8 BOM
    $csvRes = $this->actingAs($admin)->get('/api/v1/admin/reports/enrollments?format=csv');
    $csvRes->assertOk();

    $content = $csvRes->streamedContent();
    // Check BOM (\xEF\xBB\xBF)
    expect(str_starts_with($content, "\xEF\xBB\xBF"))->toBeTrue();
    expect($content)->toContain('কামাল হোসেন');
    expect($content)->toContain('বিসিএস প্রিলি কোর্স');
});
