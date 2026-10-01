<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\CourseDetailResource;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CourseController extends Controller
{
    /** Published courses: ?category=slug&sub=slug&q=&free=1&featured=1&page= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $courses = Course::query()->published()
            ->with(['category', 'subCategory', 'teachers'])
            ->when($request->query('category'), fn ($query, $slug) => $query->whereHas('category', fn ($c) => $c->where('slug', $slug)))
            ->when($request->query('sub'), fn ($query, $slug) => $query->whereHas('subCategory', fn ($c) => $c->where('slug', $slug)))
            ->when($request->query('q'), fn ($query, $term) => $query->where('title', 'like', '%'.addcslashes($term, '%_\\').'%'))
            ->when($request->boolean('free'), fn ($query) => $query->where('price', 0))
            ->when($request->boolean('featured'), fn ($query) => $query->where('is_featured', true))
            ->ordered()
            ->paginate(min(max((int) $request->query('per_page', 12), 1), 48))
            ->withQueryString();

        return CourseResource::collection($courses);
    }

    public function show(string $slug): CourseDetailResource
    {
        $course = Course::query()->published()->where('slug', $slug)
            ->with(['category', 'subCategory', 'features', 'teachers'])
            ->firstOrFail();

        return new CourseDetailResource($course);
    }
}
