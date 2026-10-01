<?php

use App\Enums\EnrollmentSource;
use App\Enums\ResponseStatus;
use App\Enums\UserRole;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FormResponse;
use App\Models\PaymentMethod;
use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    Storage::fake('public');
});

it('renders checkout details with active payment methods and resolved header', function () {
    app(SettingsService::class)->put(['checkout.default_form_header' => 'ডিফল্ট হেডার নির্দেশনা']);

    $course = Course::factory()->create([
        'price' => 1200,
        'offer_price' => 1000,
    ]);

    $method = PaymentMethod::factory()->create([
        'name' => 'bKash Personal',
        'account_number' => '01711000000',
        'is_active' => true,
    ]);

    $student = User::factory()->create(['role' => UserRole::Student]);

    $response = $this->actingAs($student)->getJson("/api/v1/courses/{$course->slug}/checkout");

    $response->assertOk()
        ->assertJsonPath('course.id', $course->id)
        ->assertJsonPath('expected_amount', 1000)
        ->assertJsonPath('header_description', 'ডিফল্ট হেডার নির্দেশনা')
        ->assertJsonCount(1, 'payment_methods')
        ->assertJsonPath('payment_methods.0.account_number', '01711000000');
});

it('allows a student to submit payment and stores screenshot privately', function () {
    $course = Course::factory()->create([
        'price' => 1500,
    ]);

    $method = PaymentMethod::factory()->create([
        'account_number' => '01811000000',
        'is_active' => true,
    ]);

    $student = User::factory()->create(['role' => UserRole::Student]);

    $screenshot = UploadedFile::fake()->image('proof.jpg', 600, 800)->size(500);

    $payload = [
        'name' => 'তানভীর আহমেদ',
        'payment_method_id' => $method->id,
        'sender_number' => '01712345678',
        'transaction_id' => 'TXN998877',
        'amount' => 1500,
        'screenshot' => $screenshot,
    ];

    $response = $this->actingAs($student)
        ->postJson("/api/v1/courses/{$course->slug}/payments", $payload);

    $response->assertCreated()
        ->assertJsonPath('status', 'pending')
        ->assertJsonPath('transaction_id', 'TXN998877');

    $saved = FormResponse::where('transaction_id', 'TXN998877')->firstOrFail();
    expect($saved->status)->toBe(ResponseStatus::Pending)
        ->and($saved->amount)->toBe(1500)
        ->and($saved->expected_amount)->toBe(1500)
        ->and($saved->screenshot_path)->not->toBeNull();

    Storage::disk('local')->assertExists($saved->screenshot_path);
    Storage::disk('public')->assertMissing($saved->screenshot_path);
});

it('prevents a student from submitting multiple pending payments for the same course', function () {
    $course = Course::factory()->create(['price' => 1000]);
    $method = PaymentMethod::factory()->create(['is_active' => true]);
    $student = User::factory()->create(['role' => UserRole::Student]);

    FormResponse::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'payment_form_id' => $course->paymentForm->id,
        'status' => ResponseStatus::Pending,
    ]);

    $payload = [
        'name' => 'শিক্ষার্থী',
        'payment_method_id' => $method->id,
        'sender_number' => '01712345678',
        'transaction_id' => 'TXN112233',
        'amount' => 1000,
        'screenshot' => UploadedFile::fake()->image('proof1.jpg'),
    ];

    $response = $this->actingAs($student)
        ->postJson("/api/v1/courses/{$course->slug}/payments", $payload);

    $response->assertStatus(422)
        ->assertJsonPath('message', 'এই কোর্সের জন্য আপনার একটি পেমেন্ট ইতিমধ্যে পর্যালোচনার অধীনে আছে।');
});

it('rejects duplicate transaction ID on the same payment method with Bangla message', function () {
    $course1 = Course::factory()->create(['price' => 1000]);
    $course2 = Course::factory()->create(['price' => 1000]);
    $method = PaymentMethod::factory()->create(['is_active' => true]);

    $student1 = User::factory()->create(['role' => UserRole::Student]);
    $student2 = User::factory()->create(['role' => UserRole::Student]);

    FormResponse::factory()->create([
        'user_id' => $student1->id,
        'course_id' => $course1->id,
        'payment_method_id' => $method->id,
        'transaction_id' => 'TRX_DUPLICATE_123',
        'status' => ResponseStatus::Approved,
    ]);

    $payload = [
        'name' => 'অন্য শিক্ষার্থী',
        'payment_method_id' => $method->id,
        'sender_number' => '01712345678',
        'transaction_id' => 'TRX_DUPLICATE_123',
        'amount' => 1000,
        'screenshot' => UploadedFile::fake()->image('proof2.jpg'),
    ];

    $response = $this->actingAs($student2)
        ->postJson("/api/v1/courses/{$course2->slug}/payments", $payload);

    $response->assertStatus(422)
        ->assertJsonPath('message', 'এই ট্রানজেকশন আইডি ইতিমধ্যে ব্যবহৃত হয়েছে।');
});

it('allows a student to enroll directly in a free course', function () {
    $course = Course::factory()->create([
        'price' => 0,
        'offer_price' => null,
        'facebook_group_url' => 'https://facebook.com/groups/free-prep',
    ]);

    $student = User::factory()->create(['role' => UserRole::Student]);

    $response = $this->actingAs($student)
        ->postJson("/api/v1/courses/{$course->slug}/enroll-free");

    $response->assertCreated()
        ->assertJsonPath('course.facebook_group_url', 'https://facebook.com/groups/free-prep');

    $enrollment = Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->firstOrFail();
    expect($enrollment->source)->toBe(EnrollmentSource::Free)
        ->and($enrollment->paid_amount)->toBe(0);
});

it('rejects free enrollment on a paid course', function () {
    $course = Course::factory()->create(['price' => 500]);
    $student = User::factory()->create(['role' => UserRole::Student]);

    $response = $this->actingAs($student)
        ->postJson("/api/v1/courses/{$course->slug}/enroll-free");

    $response->assertStatus(422)
        ->assertJsonPath('message', 'এটি একটি পেইড কোর্স। চেকআউটের মাধ্যমে ভর্তি হোন।');
});

it('lists enrolled courses with facebook group links on /me/courses', function () {
    $course = Course::factory()->create([
        'title' => 'বিসিএস প্রিলিমিনারি ব্যাচ',
        'facebook_group_url' => 'https://facebook.com/groups/bcs-batch-secret',
    ]);

    $student = User::factory()->create(['role' => UserRole::Student]);

    Enrollment::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'paid_amount' => 1500,
    ]);

    $response = $this->actingAs($student)->getJson('/api/v1/me/courses');

    $response->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.course.facebook_group_url', 'https://facebook.com/groups/bcs-batch-secret')
        ->assertJsonPath('data.0.course.title', 'বিসিএস প্রিলিমিনারি ব্যাচ');
});

it('lists payment submissions on /me/payments', function () {
    $course = Course::factory()->create(['title' => 'ব্যাংক জব ক্র্যাশ কোর্স']);
    $student = User::factory()->create(['role' => UserRole::Student]);

    FormResponse::factory()->create([
        'user_id' => $student->id,
        'course_id' => $course->id,
        'status' => ResponseStatus::Pending,
        'transaction_id' => 'TXN_STUDENT_VIEW',
        'amount' => 1200,
    ]);

    $response = $this->actingAs($student)->getJson('/api/v1/me/payments');

    $response->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.transaction_id', 'TXN_STUDENT_VIEW')
        ->assertJsonPath('data.0.status', 'pending');
});

it('allows student to update profile and password', function () {
    $student = User::factory()->create([
        'name' => 'পুরনো নাম',
        'password' => 'secret1234',
        'role' => UserRole::Student,
    ]);

    $updateResponse = $this->actingAs($student)->putJson('/api/v1/me/profile', [
        'name' => 'নতুন নাম',
        'age' => 24,
        'facebook_url' => 'https://facebook.com/newprofile',
    ]);

    $updateResponse->assertOk()
        ->assertJsonPath('user.name', 'নতুন নাম')
        ->assertJsonPath('user.age', 24);

    expect($student->fresh()->name)->toBe('নতুন নাম');

    // Update password
    $pwdResponse = $this->actingAs($student)->putJson('/api/v1/me/password', [
        'current_password' => 'secret1234',
        'password' => 'newpassword123',
        'password_confirmation' => 'newpassword123',
    ]);

    $pwdResponse->assertOk();
    expect(Hash::check('newpassword123', $student->fresh()->password))->toBeTrue();
});

it('allows a student to submit payments for multiple different courses without being throttled', function () {
    $course1 = Course::factory()->create(['price' => 1500]);
    $course2 = Course::factory()->create(['price' => 2000]);

    $method = PaymentMethod::factory()->create([
        'account_number' => '01811000000',
        'is_active' => true,
    ]);

    $student = User::factory()->create(['role' => UserRole::Student]);

    // First course payment
    $screenshot1 = UploadedFile::fake()->image('proof1.jpg', 600, 800)->size(500);
    $response1 = $this->actingAs($student)->postJson("/api/v1/courses/{$course1->slug}/payments", [
        'name' => 'তানভীর আহমেদ',
        'payment_method_id' => $method->id,
        'sender_number' => '01712345678',
        'transaction_id' => 'TXN_COURSE_ONE',
        'amount' => 1500,
        'screenshot' => $screenshot1,
    ]);
    $response1->assertCreated();

    // Second course payment by the same student
    $screenshot2 = UploadedFile::fake()->image('proof2.jpg', 600, 800)->size(500);
    $response2 = $this->actingAs($student)->postJson("/api/v1/courses/{$course2->slug}/payments", [
        'name' => 'তানভীর আহমেদ',
        'payment_method_id' => $method->id,
        'sender_number' => '01712345678',
        'transaction_id' => 'TXN_COURSE_TWO',
        'amount' => 2000,
        'screenshot' => $screenshot2,
    ]);
    $response2->assertCreated();

    expect(FormResponse::where('user_id', $student->id)->count())->toBe(2);
});
