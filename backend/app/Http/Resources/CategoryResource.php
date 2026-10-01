<?php

namespace App\Http\Resources;

use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Category
 */
class CategoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $counted = isset($this->courses_count) || isset($this->sub_category_courses_count);

        return [
            'id' => $this->id,
            'parent_id' => $this->parent_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
            'courses_count' => $this->when($counted, fn () => ($this->courses_count ?? 0) + ($this->sub_category_courses_count ?? 0)),
            'children' => CategoryResource::collection($this->whenLoaded('children')),
        ];
    }
}
