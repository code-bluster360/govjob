<?php

namespace App\Http\Resources;

use App\Http\Resources\Concerns\FormatsDates;
use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public course card data. Never includes the Facebook group link (architecture §6.4).
 *
 * @mixin Course
 */
class CourseResource extends JsonResource
{
    use FormatsDates;

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $pricing = $this->resource->pricing();
        $offerActive = $pricing->offerActive();

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'short_description' => $this->short_description,
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            'sub_category' => $this->whenLoaded('subCategory', fn () => $this->subCategory ? [
                'id' => $this->subCategory->id,
                'name' => $this->subCategory->name,
                'slug' => $this->subCategory->slug,
            ] : null),
            'price' => $this->price,
            'offer_price' => $offerActive ? $this->offer_price : null,
            'offer_expires_at' => $offerActive ? $this->iso($this->offer_expires_at) : null,
            'effective_price' => $pricing->effectivePrice(),
            'discount_percent' => $pricing->discountPercent(),
            'is_free' => $pricing->isFree(),
            'banner_url' => $this->banner_url,
            'card_url' => $this->card_url,
            'enrollment_starts_at' => $this->iso($this->enrollment_starts_at),
            'enrollment_ends_at' => $this->iso($this->enrollment_ends_at),
            'class_starts_at' => $this->iso($this->class_starts_at),
            'class_ends_at' => $this->iso($this->class_ends_at),
            'window' => $pricing->window()->value,
            'is_featured' => $this->is_featured,
            'teachers' => $this->whenLoaded('teachers', fn () => $this->teachers->map(fn ($teacher) => [
                'id' => $teacher->id,
                'name' => $teacher->name,
                'photo_url' => $teacher->photo_url,
            ])->all()),
        ];
    }
}
