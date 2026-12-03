<?php

use App\Enums\UserStatus;
use App\Models\Course;
use App\Models\CourseMaterial;
use App\Models\CourseSubject;
use App\Models\CourseTopic;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    $this->course = Course::factory()->create();
    $this->subject = CourseSubject::create(['course_id' => $this->course->id, 'title' => 'Private subject']);
    $this->topic = CourseTopic::create(['course_subject_id' => $this->subject->id, 'title' => 'Private class', 'is_published' => true]);
    Storage::disk('local')->put('course-materials/security.pdf', '%PDF-1.4 private-test-content');
    $this->material = CourseMaterial::create(['course_topic_id' => $this->topic->id, 'title' => 'Private notes', 'type' => 'pdf', 'file_path' => 'course-materials/security.pdf', 'file_name' => 'notes.pdf']);
    $this->student = User::factory()->create();
    $this->enrollment = Enrollment::factory()->create(['user_id' => $this->student->id, 'course_id' => $this->course->id]);
    $this->listing = "/api/v1/me/courses/{$this->course->id}/materials";
    $this->download = "/api/v1/courses/{$this->course->id}/materials/{$this->material->id}/file";
    $this->adminBase = "/api/v1/admin/courses/{$this->course->id}/materials";
});

it('denies shared links and range or head requests for guests and unrelated students', function () {
    foreach (['GET', 'HEAD'] as $method) {
        $this->json($method, $this->download, [], ['Range' => 'bytes=0-9'])->assertUnauthorized();
    }
    $unrelated = User::factory()->create();
    Enrollment::factory()->create(['user_id' => $unrelated->id]);
    $this->actingAs($unrelated);
    foreach (['GET', 'HEAD'] as $method) {
        $this->json($method, $this->download, [], ['Range' => 'bytes=0-9'])->assertForbidden();
    }
    $this->getJson($this->listing.'?user_id='.$this->student->id.'&role=admin&is_enrolled=1&is_published=1')->assertForbidden();
});

it('rejects material IDs from another course even when the URL course is enrolled', function () {
    $other = Course::factory()->create();
    $this->actingAs($this->student)
        ->getJson("/api/v1/courses/{$other->id}/materials/{$this->material->id}/file")->assertNotFound();
    Enrollment::factory()->create(['user_id' => $this->student->id, 'course_id' => $other->id]);
    $this->getJson("/api/v1/courses/{$other->id}/materials/{$this->material->id}/file")->assertNotFound();
});

it('revokes file access on enrollment removal blocking unpublishing and deletion', function (string $change, int $status) {
    $this->actingAs($this->student)->get($this->download)->assertOk();
    match ($change) {
        'enrollment' => $this->enrollment->delete(),
        'blocked' => $this->student->forceFill(['status' => UserStatus::Blocked])->save(),
        'draft' => $this->topic->update(['is_published' => false]),
        'deleted' => $this->material->delete(),
    };
    $this->getJson($this->download)->assertStatus($status);
})->with([['enrollment', 403], ['blocked', 403], ['draft', 404], ['deleted', 404]]);

it('denies every management operation to enrolled students regardless of submitted role fields', function () {
    $this->actingAs($this->student);
    $this->getJson('/api/v1/admin/material-courses')->assertForbidden();
    $this->getJson($this->adminBase)->assertForbidden();
    foreach (['subjects' => $this->subject->id, 'topics' => $this->topic->id, 'resources' => $this->material->id] as $kind => $id) {
        $payload = ['role' => 'admin', 'can_manage_materials' => true, 'title' => 'Injected', 'course_subject_id' => $this->subject->id, 'course_topic_id' => $this->topic->id];
        $this->postJson("{$this->adminBase}/$kind", $payload)->assertForbidden();
        $this->postJson("{$this->adminBase}/$kind/$id", $payload)->assertForbidden();
        $this->deleteJson("{$this->adminBase}/$kind/$id")->assertForbidden();
        $this->postJson("{$this->adminBase}/$kind/reorder", ['ids' => [$id]])->assertForbidden();
    }
    $this->putJson('/api/v1/me/profile', ['name' => 'Student', 'role' => 'admin', 'can_manage_materials' => true])->assertOk();
    expect($this->student->fresh()->canManageMaterials())->toBeFalse();
    $this->getJson($this->adminBase)->assertForbidden();
});

it('denies files and management immediately after staff permission is revoked', function () {
    $staff = User::factory()->staff()->create();
    $staff->forceFill(['can_manage_materials' => true])->save();
    $this->actingAs($staff)->get($this->download)->assertOk();
    $this->getJson($this->adminBase)->assertOk();
    $staff->forceFill(['can_manage_materials' => false])->save();
    $this->getJson($this->download)->assertForbidden();
    $this->getJson($this->adminBase)->assertForbidden();
    $this->postJson($this->adminBase.'/subjects', ['title' => 'Blocked'])->assertForbidden();
});

it('never leaks private resource URLs or paths through the public catalog', function () {
    $secret = 'https://example.com/private-exam-token';
    CourseMaterial::create(['course_topic_id' => $this->topic->id, 'title' => 'Secret exam', 'type' => 'exam', 'url' => $secret]);
    foreach (['/api/v1/courses', '/api/v1/courses/'.$this->course->slug] as $url) {
        $this->getJson($url)->assertOk()->assertDontSee($secret, false)->assertDontSee('course-materials/security.pdf', false)->assertDontSee('Private notes', false);
    }
});

it('does not expose a generic signed URL route for private storage', function () {
    expect(config('filesystems.disks.local.serve'))->toBeFalse();
    expect(Route::has('storage.local'))->toBeFalse();
    $this->get('/storage/course-materials/security.pdf')->assertNotFound();
    $this->get('/storage/app/private/course-materials/security.pdf')->assertNotFound();
});

it('does not cache protected listings or file bytes', function () {
    $this->actingAs($this->student);
    foreach ([$this->listing, $this->download] as $url) {
        $response = $this->getJson($url)->assertOk();
        expect($response->headers->get('Cache-Control'))->toContain('private')->toContain('no-store');
    }
});
