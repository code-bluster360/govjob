<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CategoryController extends Controller
{
    /** Active category tree: [{id, name, slug, children: [...]}] */
    public function index(): AnonymousResourceCollection
    {
        $categories = Category::query()->topLevel()->active()->ordered()
            ->with(['children' => fn ($query) => $query->active()])
            ->get();

        return CategoryResource::collection($categories);
    }
}
