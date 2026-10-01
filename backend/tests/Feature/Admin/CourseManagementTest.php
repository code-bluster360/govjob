<?php

use App\Models\Category;
use App\Models\Course;
use App\Models\Teacher;
use App\Models\User;
use App\Services\MediaService;
use App\Services\SettingsService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

beforeEach(function () {
    Storage::fake('public');
    $this->actingAs(User::factory()->admin()->create());
});

function validCoursePayload(array $overrides = []): array
{
    $category = Category::factory()->create();

    return array_merge([
        'title' => '51st BCS Preliminary Math Course',
        'category_id' => $category->id,
        'sub_category_id' => Category::factory()->childOf($category)->create()->id,
        'short_description' => 'উদ্দেশ্য ৫১তম বিসিএস',
        'description' => '<p>পূর্ণাঙ্গ প্রস্তুতি</p><script>alert(1)</script>',
        'price' => 4500,
        'offer_price' => 3600,
        'offer_expires_at' => '2026-12-31 23:59',
        'enrollment_starts_at' => '2026-11-01 09:00',
        'enrollment_ends_at' => '2026-11-30 23:59',
        'class_starts_at' => '2026-11-15 20:00',
        'class_ends_at' => '2027-02-15 22:00',
        'facebook_group_url' => 'https://www.facebook.com/groups/govjob-math',
        'teacher_ids' => [Teacher::factory()->create()->id],
        'features' => [
            ['text' => '১৫টি লাইভ টিউটোরিয়াল', 'icon' => 'live'],
            ['text' => 'পরীক্ষা'],
        ],
        'banner' => UploadedFile::fake()->image('banner.jpg', 1600, 900),
        'syllabus' => UploadedFile::fake()->create('syllabus.pdf', 200, 'application/pdf'),
        'form_header_description' => '<p>রেফারেন্সে <strong>মোবাইল নম্বর</strong> লিখুন</p><script>steal()</script><img src="x" onerror="alert(1)">',
        'form_is_active' => '1',
        'status' => 'published',
        'is_featured' => '1',
    ], $overrides);
}

it('creates a course with its payment form, media, features and teachers', function () {
    $payload = validCoursePayload();

    $response = $this->postJson('/api/v1/admin/courses', $payload)
        ->assertCreated()
        ->assertJsonPath('slug', '51st-bcs-preliminary-math-course')
        ->assertJsonPath('effective_price', 3600)
        ->assertJsonPath('facebook_group_url', 'https://www.facebook.com/groups/govjob-math')
        ->assertJsonPath('payment_form.is_active', true)
        ->assertJsonPath('features.0.icon', 'live')
        ->assertJsonPath('features.1.icon', 'check')
        ->assertJsonPath('teacher_ids', $payload['teacher_ids']);

    $course = Course::query()->with(['paymentForm', 'features', 'teachers'])->findOrFail($response->json('id'));
    $header = $course->paymentForm->header_description;

    expect($course->paymentForm->form_no)->toBeGreaterThanOrEqual(101)
        ->and($response->json('payment_form.form_no'))->toBe($course->paymentForm->form_no)
        ->and($header)->toContain('<strong>মোবাইল নম্বর</strong>')
        ->and($header)->not->toContain('script')
        ->and($header)->not->toContain('<img')
        ->and($course->description)->not->toContain('script')
        ->and($course->features)->toHaveCount(2);

    Storage::disk('public')->assertExists([
        $course->thumbnail_path,
        MediaService::cardVariant($course->thumbnail_path),
        $course->syllabus_path,
    ]);
});

it('numbers each payment form uniquely from 101 upwards', function () {
    $first = $this->postJson('/api/v1/admin/courses', validCoursePayload(['title' => 'Course one']))->assertCreated();
    $second = $this->postJson('/api/v1/admin/courses', validCoursePayload(['title' => 'Course two']))->assertCreated();

    expect($first->json('payment_form.form_no'))->toBeGreaterThanOrEqual(101)
        ->and($second->json('payment_form.form_no'))->toBeGreaterThan($first->json('payment_form.form_no'));
});

it('derives a Latin slug from a Bangla title and keeps slugs unique', function () {
    $first = $this->postJson('/api/v1/admin/courses', validCoursePayload(['title' => 'বিসিএস প্রস্তুতি']))->assertCreated();
    $second = $this->postJson('/api/v1/admin/courses', validCoursePayload(['title' => 'বিসিএস প্রস্তুতি']))->assertCreated();

    expect($first->json('slug'))->toMatch('/^[a-z0-9-]+$/')
        ->and($second->json('slug'))->toBe($first->json('slug').'-'.$second->json('id'));
});

it('stores an empty form header as null so checkout falls back to the Settings default', function () {
    app(SettingsService::class)->put(['checkout.default_form_header' => '<p>ডিফল্ট নির্দেশনা</p>']);

    $id = $this->postJson('/api/v1/admin/courses', validCoursePayload(['form_header_description' => '<p> </p>']))
        ->assertCreated()
        ->assertJsonPath('payment_form.header_description', null)
        ->json('id');

    expect(Course::findOrFail($id)->paymentForm->resolvedHeaderDescription())->toBe('<p>ডিফল্ট নির্দেশনা</p>');
});

it('rejects invalid course data', function (array $overrides, string $field) {
    $this->postJson('/api/v1/admin/courses', validCoursePayload($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'offer on a free course' => [['price' => 0, 'offer_price' => 100], 'offer_price'],
    'offer not below price' => [['offer_price' => 4500], 'offer_price'],
    'offer expiry without offer' => [['offer_price' => null], 'offer_expires_at'],
    'class ends before it starts' => [['class_ends_at' => '2026-11-14 20:00'], 'class_ends_at'],
    'enrollment ends before it starts' => [['enrollment_ends_at' => '2026-10-01 09:00'], 'enrollment_ends_at'],
    'not a Facebook group link' => [['facebook_group_url' => 'https://example.com/groups/x'], 'facebook_group_url'],
    'missing banner' => [['banner' => null], 'banner'],
    'non-16:9-sized tiny banner' => [['banner' => UploadedFile::fake()->image('small.jpg', 400, 225)], 'banner'],
    'no teachers' => [['teacher_ids' => []], 'teacher_ids'],
    'unknown feature icon' => [['features' => [['text' => 'x', 'icon' => 'rocket']]], 'features.0.icon'],
    'description only markup' => [['description' => '<script>x()</script>'], 'description'],
    'form header too long' => [['form_header_description' => '<p>'.Str::repeat('ক', 5001).'</p>'], 'form_header_description'],
]);

it('rejects a sub-category that belongs to another category', function () {
    $otherSub = Category::factory()->childOf(Category::factory()->create())->create();

    $this->postJson('/api/v1/admin/courses', validCoursePayload(['sub_category_id' => $otherSub->id]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('sub_category_id');
});

it('updates a course, replacing the banner and keeping the form number', function () {
    $created = $this->postJson('/api/v1/admin/courses', validCoursePayload())->assertCreated();
    $course = Course::findOrFail($created->json('id'));
    $oldBanner = $course->thumbnail_path;

    // Browsers send multipart updates as POST + _method=PUT
    $updated = $this->postJson("/api/v1/admin/courses/{$course->id}", validCoursePayload([
        '_method' => 'PUT',
        'title' => 'Renamed course',
        'banner' => UploadedFile::fake()->image('new.png', 1920, 1080),
        'syllabus' => null,
        'remove_syllabus' => '1',
        'form_header_description' => '<p>নতুন নির্দেশনা</p>',
        'form_is_active' => '0',
    ]))->assertOk();

    $course->refresh();

    expect($updated->json('payment_form.form_no'))->toBe($created->json('payment_form.form_no'))
        ->and($updated->json('payment_form.header_description'))->toBe('<p>নতুন নির্দেশনা</p>')
        ->and($updated->json('payment_form.is_active'))->toBeFalse()
        ->and($course->title)->toBe('Renamed course')
        ->and($course->slug)->toBe('51st-bcs-preliminary-math-course')
        ->and($course->syllabus_path)->toBeNull();

    Storage::disk('public')->assertMissing([$oldBanner, MediaService::cardVariant($oldBanner)]);
    Storage::disk('public')->assertExists($course->thumbnail_path);
});

it('archives a course with a soft delete', function () {
    $id = $this->postJson('/api/v1/admin/courses', validCoursePayload())->assertCreated()->json('id');

    $this->deleteJson("/api/v1/admin/courses/{$id}")->assertNoContent();

    expect(Course::find($id))->toBeNull()
        ->and(Course::withTrashed()->find($id))->not->toBeNull();
    $this->getJson('/api/v1/courses')->assertJsonCount(0, 'data');
});

it('lists courses for admins with filters', function () {
    Course::factory()->create(['title' => 'Bank Math']);
    Course::factory()->draft()->create(['title' => 'BCS Bangla']);

    $this->getJson('/api/v1/admin/courses?status=draft')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'BCS Bangla');

    $this->getJson('/api/v1/admin/courses?q=Bank')
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Bank Math');
});
