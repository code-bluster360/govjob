<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Models\Course;
use App\Support\Slug;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    /** Full tree (active and inactive) with course counts. */
    public function index(): AnonymousResourceCollection
    {
        $categories = Category::query()->topLevel()->ordered()
            ->withCount('courses')
            ->with(['children' => fn ($query) => $query->withCount('subCategoryCourses')])
            ->get();

        return CategoryResource::collection($categories);
    }

    public function store(CategoryRequest $request): JsonResponse
    {
        $data = $request->validated();
        $category = Category::create([...$data, 'slug' => $data['slug'] ?? Slug::placeholder()]);

        if (Slug::isPlaceholder($category->slug)) {
            $category->update(['slug' => Slug::unique(Category::class, $category->name, 'category', $category->id)]);
        }

        return (new CategoryResource($category))->response()->setStatusCode(201);
    }

    public function show(Category $category): CategoryResource
    {
        return new CategoryResource($category->load('children'));
    }

    public function update(CategoryRequest $request, Category $category): CategoryResource
    {
        $data = $request->validated();

        if (empty($data['slug'])) {
            unset($data['slug']);
        }

        $category->update($data);

        return new CategoryResource($category);
    }

    public function destroy(Category $category): Response
    {
        if ($category->children()->exists()) {
            throw ValidationException::withMessages(['category' => __('govjob.category.has_children')]);
        }

        $hasCourses = Course::withTrashed()
            ->where(fn ($query) => $query->where('category_id', $category->id)->orWhere('sub_category_id', $category->id))
            ->exists();

        if ($hasCourses) {
            throw ValidationException::withMessages(['category' => __('govjob.category.has_courses')]);
        }

        $category->delete();

        return response()->noContent();
    }
}
