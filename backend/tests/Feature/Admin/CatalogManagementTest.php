<?php

use App\Models\Category;
use App\Models\Course;
use App\Models\FormResponse;
use App\Models\PaymentMethod;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->actingAs(User::factory()->admin()->create());
});

describe('categories', function () {
    it('creates categories and sub-categories with generated slugs', function () {
        $parent = $this->postJson('/api/v1/admin/categories', ['name' => 'বিসিএস'])
            ->assertCreated()
            ->json();

        $this->postJson('/api/v1/admin/categories', ['name' => 'Preliminary', 'parent_id' => $parent['id']])
            ->assertCreated()
            ->assertJsonPath('slug', 'preliminary')
            ->assertJsonPath('parent_id', $parent['id']);

        expect($parent['slug'])->toMatch('/^[a-z0-9-]+$/');

        $this->getJson('/api/v1/admin/categories')
            ->assertOk()
            ->assertJsonPath('0.children.0.name', 'Preliminary');
    });

    it('allows two levels only', function () {
        $sub = Category::factory()->childOf(Category::factory()->create())->create();

        $this->postJson('/api/v1/admin/categories', ['name' => 'Too deep', 'parent_id' => $sub->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('parent_id');
    });

    it('will not turn a category with children into a sub-category', function () {
        $withChildren = Category::factory()->create();
        Category::factory()->childOf($withChildren)->create();

        $this->putJson("/api/v1/admin/categories/{$withChildren->id}", [
            'name' => $withChildren->name,
            'parent_id' => Category::factory()->create()->id,
        ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');
    });

    it('refuses to delete categories that are still in use', function () {
        $parent = Category::factory()->create();
        Category::factory()->childOf($parent)->create();
        $withCourse = Category::factory()->create();
        Course::factory()->create(['category_id' => $withCourse->id]);

        $this->deleteJson("/api/v1/admin/categories/{$parent->id}")
            ->assertUnprocessable()
            ->assertJsonPath('errors.category.0', __('govjob.category.has_children'));

        $this->deleteJson("/api/v1/admin/categories/{$withCourse->id}")
            ->assertUnprocessable()
            ->assertJsonPath('errors.category.0', __('govjob.category.has_courses'));

        $empty = Category::factory()->create();
        $this->deleteJson("/api/v1/admin/categories/{$empty->id}")->assertNoContent();
    });
});

describe('teachers', function () {
    it('creates a teacher with a photo and qualifications', function () {
        $response = $this->postJson('/api/v1/admin/teachers', [
            'name' => 'Engr. Monir Al Islam',
            'designation' => 'মেন্টর',
            'qualifications' => ['BUET 97', 'MBA (IBA)'],
            'bio' => '<p>অভিজ্ঞ মেন্টর</p><script>x()</script>',
            'photo' => UploadedFile::fake()->image('monir.jpg', 600, 800),
        ])->assertCreated()
            ->assertJsonPath('slug', 'engr-monir-al-islam')
            ->assertJsonPath('qualifications', ['BUET 97', 'MBA (IBA)']);

        $teacher = Teacher::findOrFail($response->json('id'));

        expect($teacher->bio)->toBe('<p>অভিজ্ঞ মেন্টর</p>')
            ->and($teacher->photo_path)->toEndWith('.webp');
        Storage::disk('public')->assertExists($teacher->photo_path);
    });

    it('removes the photo file when the photo is removed', function () {
        $id = $this->postJson('/api/v1/admin/teachers', [
            'name' => 'Teacher',
            'photo' => UploadedFile::fake()->image('t.jpg', 400, 400),
        ])->json('id');
        $photo = Teacher::findOrFail($id)->photo_path;

        $this->putJson("/api/v1/admin/teachers/{$id}", ['name' => 'Teacher', 'remove_photo' => true])
            ->assertOk()
            ->assertJsonPath('photo_url', null);

        Storage::disk('public')->assertMissing($photo);
    });

    it('refuses to delete a teacher who is attached to a course', function () {
        $teacher = Teacher::factory()->create();
        Course::factory()->create()->teachers()->attach($teacher);

        $this->deleteJson("/api/v1/admin/teachers/{$teacher->id}")
            ->assertUnprocessable()
            ->assertJsonPath('errors.teacher.0', __('govjob.teacher.in_use'));
    });
});

describe('payment methods', function () {
    it('requires a receiving number before a method can be active', function () {
        $this->postJson('/api/v1/admin/payment-methods', [
            'name' => 'bKash',
            'account_type' => 'personal',
            'is_active' => true,
        ])->assertUnprocessable()->assertJsonValidationErrors('account_number');
    });

    it('accepts bKash/Nagad and 12-digit Rocket numbers, normalizing Bangla digits', function () {
        $this->postJson('/api/v1/admin/payment-methods', [
            'name' => 'bKash',
            'account_number' => '০১৭১২-৩৪৫৬৭৮',
            'account_type' => 'personal',
            'is_active' => true,
        ])->assertCreated()
            ->assertJsonPath('account_number', '01712345678')
            ->assertJsonPath('is_usable', true);

        $this->postJson('/api/v1/admin/payment-methods', [
            'name' => 'Rocket',
            'account_number' => '017123456789',
            'account_type' => 'personal',
            'is_active' => true,
        ])->assertCreated();
    });

    it('refuses to delete a method that already received payments', function () {
        $method = PaymentMethod::factory()->create();
        FormResponse::factory()->create(['payment_method_id' => $method->id]);

        $this->deleteJson("/api/v1/admin/payment-methods/{$method->id}")
            ->assertUnprocessable()
            ->assertJsonPath('errors.payment_method.0', __('govjob.payment_method.in_use'));
    });
});

describe('settings', function () {
    it('updates contact details and the default form header', function () {
        $this->putJson('/api/v1/admin/settings', [
            'contact' => ['email' => 'monirbuetbd@gmail.com', 'phone' => '01712345678'],
            'checkout' => ['default_form_header' => '<p>ডিফল্ট</p><iframe src="x"></iframe>'],
        ])->assertOk()
            ->assertJsonPath('contact.email', 'monirbuetbd@gmail.com')
            ->assertJsonPath('checkout.default_form_header', '<p>ডিফল্ট</p>');

        $this->getJson('/api/v1/admin/settings')
            ->assertOk()
            ->assertJsonPath('contact.phone', '01712345678')
            ->assertJsonPath('social.youtube', null);
    });

    it('validates settings', function () {
        $this->putJson('/api/v1/admin/settings', ['contact' => ['email' => 'not-an-email']])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('contact.email');
    });
});
