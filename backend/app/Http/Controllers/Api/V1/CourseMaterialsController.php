<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\CourseMaterial;
use App\Models\CourseSubject;
use App\Models\CourseTopic;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\HeaderUtils;

class CourseMaterialsController extends Controller
{
    private function authorizeManager(Request $request): void
    {
        abort_unless($request->user()->canManageMaterials(), 403);
    }

    public function courses(Request $request)
    {
        $this->authorizeManager($request);

        return response()->json(['data' => Course::query()->orderBy('title')->get(['id', 'title'])]);
    }

    public function index(Request $request, Course $course)
    {
        $manager = $request->is('api/v1/admin/*');
        if ($manager) {
            $this->authorizeManager($request);
        } else {
            abort_unless($course->isEnrolled($request->user()), 403);
        }
        $subjects = CourseSubject::where('course_id', $course->id)
            ->orderBy('sort_order')->orderBy('id')
            ->with(['topics' => function ($query) use ($manager) {
                if (! $manager) {
                    $query->where('is_published', true);
                }
                $query->with('materials');
            }])->get();
        foreach ($subjects as $subject) {
            foreach ($subject->topics as $topic) {
                foreach ($topic->materials as $material) {
                    $material->setAttribute('download_url', $material->file_path
                        ? url("/api/v1/courses/{$course->id}/materials/{$material->id}/file") : null);
                }
            }
        }

        return response()->json(['data' => ['course' => ['id' => $course->id, 'title' => $course->title], 'subjects' => $subjects]])
            ->header('Cache-Control', 'private, no-store');
    }

    /** All lookups are scoped to the URL's course, including mutation and reorder IDs. */
    private function items(Course $course, string $kind)
    {
        $subjects = CourseSubject::where('course_id', $course->id)->select('id');
        $topics = CourseTopic::whereIn('course_subject_id', $subjects)->select('id');

        return match ($kind) {
            'subjects' => CourseSubject::where('course_id', $course->id),
            'topics' => CourseTopic::whereIn('course_subject_id', $subjects),
            'resources' => CourseMaterial::whereIn('course_topic_id', $topics),
            default => abort(404),
        };
    }

    public function store(Request $request, Course $course, string $kind)
    {
        return $this->save($request, $course, $kind);
    }

    public function update(Request $request, Course $course, string $kind, int $id)
    {
        return $this->save($request, $course, $kind, $id);
    }

    private function save(Request $request, Course $course, string $kind, ?int $id = null)
    {
        $this->authorizeManager($request);
        $existing = $id ? $this->items($course, $kind)->findOrFail($id) : null;
        $rules = ['title' => ['required', 'string', 'max:255']];
        if ($kind === 'topics') {
            $rules += ['course_subject_id' => ['required', 'integer'], 'description' => ['nullable', 'string', 'max:5000'], 'is_published' => ['required', 'boolean']];
        } elseif ($kind === 'resources') {
            $rules += [
                'course_topic_id' => ['required', 'integer'],
                'type' => ['required', Rule::in(['youtube', 'video', 'pdf', 'exam', 'link', 'file'])],
                'url' => ['nullable', 'url:http,https', 'max:2048'],
                'file' => ['nullable', 'file', 'max:51200'],
            ];
        } else {
            abort_unless($kind === 'subjects', 404);
        }
        $data = $request->validate($rules);
        if ($kind === 'subjects') {
            $data['course_id'] = $course->id;
        } elseif ($kind === 'topics') {
            $this->items($course, 'subjects')->findOrFail($data['course_subject_id']);
        } else {
            $this->items($course, 'topics')->findOrFail($data['course_topic_id']);
            $file = $request->file('file');
            $url = $data['url'] ?? null;
            if ($file && $url) {
                throw ValidationException::withMessages(['file' => 'Choose either a file or a link.']);
            }
            $keepsFile = $existing?->file_path && ! $url && ! $file && $existing->type === $data['type'];
            if (! $url && ! $file && ! $keepsFile) {
                throw ValidationException::withMessages(['url' => 'Add a link or upload a file.']);
            }
            if (in_array($data['type'], ['youtube', 'exam', 'link']) && ! $url) {
                throw ValidationException::withMessages(['url' => 'This resource type requires a link.']);
            }
            if ($data['type'] === 'youtube' && $url) {
                $host = strtolower(parse_url($url, PHP_URL_HOST) ?? '');
                if (! in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'])) {
                    throw ValidationException::withMessages(['url' => 'Enter a YouTube link.']);
                }
            }
            if ($file) {
                $allowed = match ($data['type']) {
                    'pdf' => 'pdf',
                    'video' => 'mp4,webm',
                    'file' => 'pdf,zip,doc,docx,ppt,pptx,xls,xlsx,txt,jpg,jpeg,png',
                    default => '',
                };
                $request->validate(['file' => ['mimes:'.$allowed]]);
            }
            unset($data['file']);
            if ($url || $file) {
                $data += ['file_path' => null, 'file_name' => null, 'file_size' => null];
            }
        }
        $oldPath = $existing?->file_path;
        $newPath = null;
        try {
            if ($kind === 'resources' && $request->hasFile('file')) {
                $newPath = $request->file('file')->store("course-materials/{$course->id}", 'local');
                abort_unless($newPath, 500, 'Could not store the uploaded file.');
                $data['file_path'] = $newPath;
                $data['file_name'] = basename($request->file('file')->getClientOriginalName());
                $data['file_size'] = $request->file('file')->getSize();
                $data['url'] = null;
            }
            $item = DB::transaction(function () use ($course, $kind, $existing, $data) {
                Course::whereKey($course->id)->lockForUpdate()->firstOrFail();
                $parentKey = match ($kind) {
                    'subjects' => 'course_id', 'topics' => 'course_subject_id', 'resources' => 'course_topic_id',
                };
                $values = $data;
                if (! $existing || (int) $data[$parentKey] !== $existing->$parentKey) {
                    $values['sort_order'] = ($this->items($course, $kind)->where($parentKey, $data[$parentKey])->max('sort_order') ?? -1) + 1;
                }
                $item = $existing ?? match ($kind) {
                    'subjects' => new CourseSubject, 'topics' => new CourseTopic, 'resources' => new CourseMaterial,
                };
                $item->fill($values)->save();

                return $item;
            });
        } catch (\Throwable $e) {
            if ($newPath) {
                Storage::disk('local')->delete($newPath);
            }
            throw $e;
        }
        if ($oldPath && $oldPath !== $item->file_path) {
            Storage::disk('local')->delete($oldPath);
        }

        return response()->json(['data' => $item], $id ? 200 : 201);
    }

    public function destroy(Request $request, Course $course, string $kind, int $id)
    {
        $this->authorizeManager($request);
        $paths = DB::transaction(function () use ($course, $kind, $id) {
            Course::whereKey($course->id)->lockForUpdate()->firstOrFail();
            $item = $this->items($course, $kind)->findOrFail($id);
            $materials = match ($kind) {
                'subjects' => CourseMaterial::whereIn('course_topic_id', $item->topics()->select('id'))->get(),
                'topics' => $item->materials()->get(),
                'resources' => collect([$item]),
            };
            $paths = $materials->pluck('file_path')->filter()->all();
            $item->delete();

            return $paths;
        });
        Storage::disk('local')->delete($paths);

        return response()->noContent();
    }

    public function reorder(Request $request, Course $course, string $kind)
    {
        $this->authorizeManager($request);
        $data = $request->validate(['ids' => ['required', 'array', 'min:1', 'max:2000'], 'ids.*' => ['required', 'integer', 'distinct'], 'parent_id' => ['nullable', 'integer']]);
        DB::transaction(function () use ($course, $kind, $data) {
            Course::whereKey($course->id)->lockForUpdate()->firstOrFail();
            $query = $this->items($course, $kind);
            if ($kind !== 'subjects') {
                $query->where($kind === 'topics' ? 'course_subject_id' : 'course_topic_id', $data['parent_id'] ?? 0);
            }
            $ids = $query->pluck('id')->all();
            $requested = array_map('intval', $data['ids']);
            sort($ids);
            $sorted = $requested;
            sort($sorted);
            if ($ids !== $sorted) {
                throw ValidationException::withMessages(['ids' => 'The list changed. Refresh and reorder all items in this parent.']);
            }
            foreach ($requested as $position => $id) {
                $this->items($course, $kind)->whereKey($id)->update(['sort_order' => $position]);
            }
        });

        return response()->noContent();
    }

    public function file(Request $request, Course $course, int $id)
    {
        $material = $this->items($course, 'resources')->findOrFail($id);
        if (! $request->user()->canManageMaterials()) {
            abort_unless($request->user()->role->value === 'student' && $course->isEnrolled($request->user()), 403);
            abort_unless(CourseTopic::whereKey($material->course_topic_id)->where('is_published', true)->exists(), 404);
        }
        abort_unless($material->file_path && Storage::disk('local')->exists($material->file_path), 404);

        return response()->file(Storage::disk('local')->path($material->file_path), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => HeaderUtils::makeDisposition(
                in_array($material->type, ['pdf', 'video']) ? 'inline' : 'attachment',
                $material->file_name, 'material.'.pathinfo($material->file_path, PATHINFO_EXTENSION)
            ),
        ])->setPrivate();
    }
}
