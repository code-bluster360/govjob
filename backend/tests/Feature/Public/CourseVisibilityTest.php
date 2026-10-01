<?php

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

/*
| The Facebook group link is the product (architecture §6.4): only admin/staff and
| students enrolled in that course may receive it, and never from list endpoints.
*/

beforeEach(function () {
    $this->course = Course::factory()->create(['slug' => 'math', 'facebook_group_url' => 'https://facebook.com/groups/secret']);
});

it('never exposes the group link to guests', function () {
    $this->getJson('/api/v1/courses')
        ->assertOk()
        ->assertJsonMissingPath('data.0.facebook_group_url')
        ->assertDontSee('groups/secret', false);

    $this->getJson('/api/v1/courses/math')
        ->assertOk()
        ->assertJsonMissingPath('facebook_group_url')
        ->assertJsonPath('viewer', null)
        ->assertDontSee('groups/secret', false);
});

it('hides the group link from students who are not enrolled', function () {
    $this->actingAs(User::factory()->create())
        ->getJson('/api/v1/courses/math')
        ->assertOk()
        ->assertJsonMissingPath('facebook_group_url')
        ->assertJsonPath('viewer.is_enrolled', false);
});

it('shows the group link to enrolled students', function () {
    $student = User::factory()->create();
    Enrollment::factory()->create(['user_id' => $student->id, 'course_id' => $this->course->id]);

    $this->actingAs($student)
        ->getJson('/api/v1/courses/math')
        ->assertOk()
        ->assertJsonPath('facebook_group_url', 'https://facebook.com/groups/secret')
        ->assertJsonPath('viewer.is_enrolled', true);
});

it('does not leak a link from another course the student is enrolled in', function () {
    $student = User::factory()->create();
    Enrollment::factory()->create(['user_id' => $student->id]); // a different course

    $this->actingAs($student)
        ->getJson('/api/v1/courses/math')
        ->assertJsonMissingPath('facebook_group_url');
});

it('shows the group link to staff and admins on the detail page only', function (string $role) {
    $user = User::factory()->{$role}()->create();

    $this->actingAs($user)->getJson('/api/v1/courses/math')
        ->assertJsonPath('facebook_group_url', 'https://facebook.com/groups/secret');

    $this->actingAs($user)->getJson('/api/v1/courses')
        ->assertDontSee('groups/secret', false);
})->with(['staff', 'admin']);

it('hides draft and archived courses from the public', function () {
    Course::factory()->draft()->create(['slug' => 'draft-course']);
    Course::factory()->create(['slug' => 'archived-course'])->delete();

    $this->getJson('/api/v1/courses')->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/courses/draft-course')->assertNotFound()->assertJsonPath('message', __('http.not_found'));
    $this->getJson('/api/v1/courses/archived-course')->assertNotFound();
});

it('filters the catalog by category, price and search text', function () {
    $bank = Category::factory()->create(['slug' => 'bangladesh-bank']);
    Course::factory()->create(['title' => 'Bank Written Math', 'category_id' => $bank->id]);
    Course::factory()->free()->create(['title' => 'Free Orientation']);

    $this->getJson('/api/v1/courses?category=bangladesh-bank')
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Bank Written Math');

    $this->getJson('/api/v1/courses?free=1')
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.is_free', true);

    $this->getJson('/api/v1/courses?q=Orient')
        ->assertJsonCount(1, 'data');
});

it('reports prices and the enrollment window', function () {
    Course::factory()->withOffer(3600)->create(['slug' => 'offer', 'price' => 4500]);
    Course::factory()->create(['slug' => 'later', 'enrollment_starts_at' => now()->addWeek()]);

    $this->getJson('/api/v1/courses/offer')
        ->assertJsonPath('effective_price', 3600)
        ->assertJsonPath('discount_percent', 20)
        ->assertJsonPath('window', 'open');

    $this->getJson('/api/v1/courses/later')->assertJsonPath('window', 'not_open');
});
