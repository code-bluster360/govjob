<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CourseRequest;
use App\Http\Resources\Admin\CourseResource;
use App\Models\Course;
use App\Services\CourseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class CourseController extends Controller
{
    private const RELATIONS = ['category', 'subCategory', 'features', 'teachers', 'paymentForm'];

    public function __construct(private readonly CourseService $courses) {}

    /** ?q=&status=&category_id=&page= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $courses = Course::query()
            ->with(['category', 'subCategory', 'paymentForm'])
            ->withCount('enrollments')
            ->when($request->query('q'), fn ($query, $term) => $query->where('title', 'like', '%'.addcslashes($term, '%_\\').'%'))
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->when($request->query('category_id'), fn ($query, $id) => $query->where(
                fn ($where) => $where->where('category_id', $id)->orWhere('sub_category_id', $id),
            ))
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return CourseResource::collection($courses);
    }

    public function store(CourseRequest $request): JsonResponse
    {
        $course = $this->courses->create(
            $request->validated(),
            $request->file('banner'),
            $request->file('syllabus'),
        );

        return (new CourseResource($course->loadCount('enrollments')))->response()->setStatusCode(201);
    }

    public function show(Course $course): CourseResource
    {
        return new CourseResource($course->load(self::RELATIONS)->loadCount('enrollments'));
    }

    /** Multipart updates arrive as POST with _method=PUT. */
    public function update(CourseRequest $request, Course $course): CourseResource
    {
        $course = $this->courses->update(
            $course,
            $request->validated(),
            $request->file('banner'),
            $request->file('syllabus'),
            $request->boolean('remove_syllabus'),
        );

        return new CourseResource($course->loadCount('enrollments'));
    }

    /** Soft delete: enrollments and payment history stay intact. */
    public function destroy(Course $course): Response
    {
        $course->delete();

        return response()->noContent();
    }
}
