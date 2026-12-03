<?php

use App\Enums\UserStatus;
use App\Models\Course;
use App\Models\CourseMaterial;
use App\Models\CourseSubject;
use App\Models\CourseTopic;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

function materialFixture(bool $published = true): array
{
    $course = Course::factory()->create();
    $subject = CourseSubject::create(['course_id' => $course->id, 'title' => 'Math']);
    $topic = CourseTopic::create(['course_subject_id' => $subject->id, 'title' => 'Algebra', 'is_published' => $published]);

    return [$course, $subject, $topic];
}

it('allows only enrolled active students to read published materials and private files', function () {
    Storage::fake('local');
    [$course, $subject, $topic] = materialFixture();
    $draft = CourseTopic::create(['course_subject_id' => $subject->id, 'title' => 'Hidden lesson', 'is_published' => false]);
    Storage::disk('local')->put('course-materials/notes.pdf', '%PDF-1.4 test');
    $material = CourseMaterial::create(['course_topic_id' => $topic->id, 'title' => 'Notes', 'type' => 'pdf', 'file_path' => 'course-materials/notes.pdf', 'file_name' => 'নোট.pdf']);
    $hidden = CourseMaterial::create(['course_topic_id' => $draft->id, 'title' => 'Secret', 'type' => 'pdf', 'file_path' => 'course-materials/notes.pdf', 'file_name' => 'notes.pdf']);
    $url = "/api/v1/me/courses/{$course->id}/materials";
    $fileUrl = "/api/v1/courses/{$course->id}/materials/{$material->id}/file";
    $this->getJson($url)->assertUnauthorized();
    $this->getJson($fileUrl)->assertUnauthorized();
    $student = User::factory()->create();
    $this->actingAs($student)->getJson($url)->assertForbidden();
    $this->getJson($fileUrl)->assertForbidden();
    $enrollment = Enrollment::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);
    $this->getJson($url)->assertOk()->assertJsonCount(1, 'data.subjects.0.topics')
        ->assertJsonPath('data.subjects.0.topics.0.materials.0.title', 'Notes')
        ->assertJsonMissing(['file_path' => 'course-materials/notes.pdf'])
        ->assertJsonMissing(['title' => 'Hidden lesson']);
    $this->get($fileUrl)->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->getJson("/api/v1/courses/{$course->id}/materials/{$hidden->id}/file")->assertNotFound();
    $enrollment->delete();
    $this->getJson($fileUrl)->assertForbidden();
    Enrollment::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);
    $student->status = UserStatus::Blocked;
    $student->save();
    $this->getJson($url)->assertForbidden();
});

it('requires an explicit staff permission for every management operation', function () {
    [$course, $subject] = materialFixture();
    $staff = User::factory()->staff()->create();
    $base = "/api/v1/admin/courses/{$course->id}/materials";
    $this->actingAs($staff)->getJson('/api/v1/admin/material-courses')->assertForbidden();
    $this->getJson($base)->assertForbidden();
    $this->postJson("$base/subjects", ['title' => 'English'])->assertForbidden();
    $this->postJson("$base/subjects/{$subject->id}", ['title' => 'English'])->assertForbidden();
    $this->postJson("$base/subjects/reorder", ['ids' => [$subject->id]])->assertForbidden();
    $this->deleteJson("$base/subjects/{$subject->id}")->assertForbidden();
    $staff->can_manage_materials = true;
    $staff->save();
    $this->getJson('/api/v1/admin/material-courses')->assertOk();
    $this->getJson($base)->assertOk();
    $this->postJson("$base/subjects", ['title' => 'English'])->assertCreated();
    $this->getJson('/api/v1/admin/courses')->assertForbidden();
    $this->actingAs(User::factory()->create())->postJson("$base/subjects", ['title' => 'Denied'])->assertForbidden();
});

it('creates and updates subjects classes and multiple resources with safe link validation', function () {
    $this->actingAs(User::factory()->admin()->create());
    $course = Course::factory()->create();
    $base = "/api/v1/admin/courses/{$course->id}/materials";
    $subject = $this->postJson("$base/subjects", ['title' => 'English'])->assertCreated()->json('data.id');
    $topic = $this->postJson("$base/topics", ['title' => 'Grammar', 'course_subject_id' => $subject, 'is_published' => false])->assertCreated()->json('data.id');
    $this->postJson("$base/topics/$topic", ['title' => 'Grammar 1', 'course_subject_id' => $subject, 'is_published' => true])->assertOk();
    foreach (['youtube' => 'https://youtu.be/dQw4w9WgXcQ', 'pdf' => 'https://example.com/notes.pdf', 'exam' => 'https://example.com/exam'] as $type => $url) {
        $this->postJson("$base/resources", ['title' => $type, 'course_topic_id' => $topic, 'type' => $type, 'url' => $url])->assertCreated();
    }
    $this->getJson($base)->assertJsonCount(3, 'data.subjects.0.topics.0.materials');
    $this->postJson("$base/resources", ['title' => 'Bad', 'course_topic_id' => $topic, 'type' => 'link', 'url' => 'javascript:alert(1)'])->assertUnprocessable();
    $this->postJson("$base/resources", ['title' => 'Bad', 'course_topic_id' => $topic, 'type' => 'youtube', 'url' => 'https://youtube.com.evil.test/watch'])->assertUnprocessable();
    $this->postJson("$base/resources", ['title' => 'Empty', 'course_topic_id' => $topic, 'type' => 'pdf'])->assertUnprocessable();
});

it('protects cross-course IDs and persists complete scoped ordering', function () {
    [$course, $subject, $topic] = materialFixture();
    [$other, $foreignSubject, $foreignTopic] = materialFixture();
    $this->actingAs(User::factory()->admin()->create());
    $base = "/api/v1/admin/courses/{$course->id}/materials";
    $this->postJson("$base/topics", ['title' => 'Wrong', 'course_subject_id' => $foreignSubject->id, 'is_published' => true])->assertNotFound();
    $this->postJson("$base/resources", ['title' => 'Wrong', 'course_topic_id' => $foreignTopic->id, 'type' => 'exam', 'url' => 'https://example.com'])->assertNotFound();
    $this->deleteJson("$base/topics/{$foreignTopic->id}")->assertNotFound();
    $this->postJson("$base/subjects/{$foreignSubject->id}", ['title' => 'Wrong'])->assertNotFound();
    $second = CourseTopic::create(['course_subject_id' => $subject->id, 'title' => 'First', 'is_published' => true]);
    $this->postJson("$base/topics/reorder", ['parent_id' => $subject->id, 'ids' => [$second->id, $topic->id]])->assertNoContent();
    $this->getJson($base)->assertJsonPath('data.subjects.0.topics.0.id', $second->id);
    $this->postJson("$base/topics/reorder", ['parent_id' => $subject->id, 'ids' => [$topic->id, $foreignTopic->id]])->assertUnprocessable();
    $this->postJson("$base/topics/reorder", ['parent_id' => $subject->id, 'ids' => [$topic->id]])->assertUnprocessable();
    $this->postJson("$base/topics/reorder", ['parent_id' => $subject->id, 'ids' => [$topic->id, $topic->id]])->assertUnprocessable();
});

it('stores files privately replaces them and cleans up when a subject is deleted', function () {
    Storage::fake('local');
    [$course, $subject, $topic] = materialFixture();
    $this->actingAs(User::factory()->admin()->create());
    $base = "/api/v1/admin/courses/{$course->id}/materials";
    $payload = ['title' => 'Notes', 'course_topic_id' => $topic->id, 'type' => 'pdf'];
    $id = $this->postJson("$base/resources", $payload + ['file' => UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf')])->assertCreated()->json('data.id');
    $oldPath = CourseMaterial::findOrFail($id)->file_path;
    Storage::disk('local')->assertExists($oldPath);
    $this->postJson("$base/resources/$id", $payload + ['title' => 'Notes renamed'])->assertOk();
    Storage::disk('local')->assertExists($oldPath);
    $this->postJson("$base/resources/$id", $payload + ['file' => UploadedFile::fake()->create('new.pdf', 100, 'application/pdf')])->assertOk();
    Storage::disk('local')->assertMissing($oldPath);
    $newPath = CourseMaterial::findOrFail($id)->file_path;
    $this->postJson("$base/resources", $payload + ['file' => UploadedFile::fake()->create('bad.php', 10, 'application/x-httpd-php')])->assertUnprocessable();
    $this->postJson("$base/resources", $payload + ['file' => UploadedFile::fake()->create('large.pdf', 51201, 'application/pdf')])->assertUnprocessable();
    $this->deleteJson("$base/subjects/{$subject->id}")->assertNoContent();
    Storage::disk('local')->assertMissing($newPath);
    $this->assertDatabaseMissing('course_topics', ['id' => $topic->id]);
    $this->assertDatabaseMissing('course_materials', ['id' => $id]);
});

it('lets only administrators grant and revoke the materials permission', function () {
    $admin = User::factory()->admin()->create();
    $staff = User::factory()->staff()->create();
    $payload = ['name' => $staff->name, 'mobile' => $staff->mobile, 'can_manage_materials' => true];
    $this->actingAs($staff)->putJson("/api/v1/admin/staff/{$staff->id}", $payload)->assertForbidden();
    $this->actingAs($admin)->putJson("/api/v1/admin/staff/{$staff->id}", $payload)->assertOk();
    expect($staff->fresh()->canManageMaterials())->toBeTrue();
    $this->putJson("/api/v1/admin/staff/{$staff->id}", array_replace($payload, ['can_manage_materials' => false]))->assertOk();
    expect($staff->fresh()->canManageMaterials())->toBeFalse();
});

it('authenticates direct file navigation using the session without origin or referer headers', function () {
    Storage::fake('local');
    [$course, $subject, $topic] = materialFixture();
    $student = User::factory()->create();
    Enrollment::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);
    Storage::disk('local')->put('course-materials/direct.pdf', '%PDF-1.4 test');
    $material = CourseMaterial::create(['course_topic_id' => $topic->id, 'title' => 'Direct PDF', 'type' => 'pdf', 'file_path' => 'course-materials/direct.pdf', 'file_name' => 'direct.pdf']);
    $this->withSession([Auth::guard('web')->getName() => $student->id])
        ->get("/api/v1/courses/{$course->id}/materials/{$material->id}/file")
        ->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
});
