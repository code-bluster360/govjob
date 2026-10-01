<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TeacherRequest;
use App\Http\Resources\TeacherResource;
use App\Models\Teacher;
use App\Services\HtmlSanitizer;
use App\Services\MediaService;
use App\Support\Slug;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TeacherController extends Controller
{
    public function __construct(
        private readonly MediaService $media,
        private readonly HtmlSanitizer $html,
    ) {}

    public function index(): AnonymousResourceCollection
    {
        return TeacherResource::collection(Teacher::query()->ordered()->withCount('courses')->get());
    }

    public function store(TeacherRequest $request): JsonResponse
    {
        $data = $request->safe()->except(['photo', 'remove_photo']);
        $data['bio'] = $this->html->rich($data['bio'] ?? null);

        $teacher = Teacher::create([...$data, 'slug' => $data['slug'] ?? Slug::placeholder()]);

        if (Slug::isPlaceholder($teacher->slug)) {
            $teacher->slug = Slug::unique(Teacher::class, $teacher->name, 'teacher', $teacher->id);
        }

        if ($request->hasFile('photo')) {
            $teacher->photo_path = $this->media->storeTeacherPhoto($teacher, $request->file('photo'));
        }

        $teacher->save();

        return (new TeacherResource($teacher))->response()->setStatusCode(201);
    }

    public function show(Teacher $teacher): TeacherResource
    {
        return new TeacherResource($teacher->loadCount('courses'));
    }

    public function update(TeacherRequest $request, Teacher $teacher): TeacherResource
    {
        $data = $request->safe()->except(['photo', 'remove_photo']);

        if (array_key_exists('bio', $data)) {
            $data['bio'] = $this->html->rich($data['bio']);
        }

        if (empty($data['slug'])) {
            unset($data['slug']);
        }

        $teacher->fill($data);
        $replaced = null;

        if ($request->hasFile('photo')) {
            $replaced = $teacher->photo_path;
            $teacher->photo_path = $this->media->storeTeacherPhoto($teacher, $request->file('photo'));
        } elseif ($request->boolean('remove_photo')) {
            $replaced = $teacher->photo_path;
            $teacher->photo_path = null;
        }

        $teacher->save();
        $this->media->deletePublic($replaced);

        return new TeacherResource($teacher->loadCount('courses'));
    }

    public function destroy(Teacher $teacher): Response
    {
        // Includes archived (soft-deleted) courses, which keep their teacher links
        if (DB::table('course_teacher')->where('teacher_id', $teacher->id)->exists()) {
            throw ValidationException::withMessages(['teacher' => __('govjob.teacher.in_use')]);
        }

        $teacher->delete();
        $this->media->deletePublic($teacher->photo_path);

        return response()->noContent();
    }
}
