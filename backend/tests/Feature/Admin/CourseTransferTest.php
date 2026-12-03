<?php

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FormResponse;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->student = User::factory()->create();
    $this->source = Course::factory()->create();
    $this->target = Course::factory()->create(['status' => 'published']);
    $this->enrollment = Enrollment::factory()->create(['user_id' => $this->student->id, 'course_id' => $this->source->id, 'paid_amount' => 1000, 'fb_joined' => true]);
    $this->url = "/api/v1/admin/students/{$this->student->id}/transfer";
    $this->payload = ['enrollment_id' => $this->enrollment->id, 'from_course_id' => $this->source->id, 'course_id' => $this->target->id, 'additional_amount' => 200, 'request_id' => (string) Str::uuid()];
});

it('transfers access preserves the original payment and adds money only once', function () {
    $this->actingAs($this->admin)->postJson($this->url, $this->payload)->assertOk()->assertJsonPath('data.paid_amount', 1200);
    $this->postJson($this->url, $this->payload)->assertOk()->assertJsonPath('data.paid_amount', 1200);
    expect($this->source->isEnrolled($this->student))->toBeFalse();
    expect($this->target->isEnrolled($this->student))->toBeTrue();
    expect($this->enrollment->fresh()->fb_joined)->toBeFalse();
    expect(DB::table('course_transfers')->count())->toBe(1);
    $this->getJson('/api/v1/admin/dashboard')->assertJsonPath('total_revenue', 1200);
    $this->getJson("/api/v1/admin/students/{$this->student->id}")->assertJsonPath('data.course_transfers.0.additional_amount', 200);
    $this->actingAs($this->student)->getJson("/api/v1/me/courses/{$this->source->id}/materials")->assertForbidden();
    $this->getJson("/api/v1/me/courses/{$this->target->id}/materials")->assertOk();
});

it('supports a transfer without additional money and transfer back', function () {
    unset($this->payload['additional_amount']);
    $this->actingAs($this->admin)->postJson($this->url, $this->payload)->assertOk()->assertJsonPath('data.paid_amount', 1000);
    $this->postJson($this->url, array_replace($this->payload, ['from_course_id' => $this->target->id, 'course_id' => $this->source->id, 'request_id' => (string) Str::uuid()]))->assertOk();
    expect(DB::table('course_transfers')->count())->toBe(2);
});

it('rejects staff students forged ownership stale requests and invalid amounts', function () {
    $this->actingAs(User::factory()->staff()->create())->postJson($this->url, $this->payload)->assertForbidden();
    $this->actingAs($this->student)->postJson($this->url, $this->payload)->assertForbidden();
    $this->actingAs($this->admin);
    foreach ([-1, 1.5, 2147483648] as $amount) {
        $this->postJson($this->url, array_replace($this->payload, ['additional_amount' => $amount]))->assertUnprocessable();
    }
    $other = User::factory()->create();
    $this->postJson("/api/v1/admin/students/{$other->id}/transfer", $this->payload)->assertNotFound();
    $this->postJson($this->url, array_replace($this->payload, ['from_course_id' => 999999]))->assertConflict();
    $this->postJson($this->url, array_replace($this->payload, ['course_id' => $this->source->id]))->assertUnprocessable();
    expect($this->enrollment->fresh()->course_id)->toBe($this->source->id);
});

it('rejects duplicate enrollments and unpublished destination courses', function () {
    $this->actingAs($this->admin);
    $this->target->update(['status' => 'draft']);
    $this->postJson($this->url, $this->payload)->assertNotFound();
    $this->target->update(['status' => 'published']);
    Enrollment::factory()->create(['user_id' => $this->student->id, 'course_id' => $this->target->id]);
    $this->postJson($this->url, $this->payload)->assertUnprocessable();
    expect(DB::table('course_transfers')->count())->toBe(0);
});

it('prevents original payment unapproval from silently removing transferred access', function () {
    $response = FormResponse::factory()->create(['user_id' => $this->student->id, 'course_id' => $this->source->id, 'status' => 'approved']);
    $this->enrollment->update(['form_response_id' => $response->id]);
    $this->actingAs($this->admin)->postJson($this->url, $this->payload)->assertOk();
    $this->postJson("/api/v1/admin/form-responses/{$response->id}/unapprove")->assertConflict();
    expect($this->target->isEnrolled($this->student))->toBeTrue();
});
