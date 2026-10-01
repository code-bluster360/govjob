<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Concerns\FormatsDates;
use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Everything the admin course form edits, including the Facebook group link and
 * the payment form (form number, header description, active flag).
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

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'category_id' => $this->category_id,
            'sub_category_id' => $this->sub_category_id,
            'category' => $this->whenLoaded('category', fn () => ['id' => $this->category->id, 'name' => $this->category->name]),
            'sub_category' => $this->whenLoaded('subCategory', fn () => $this->subCategory
                ? ['id' => $this->subCategory->id, 'name' => $this->subCategory->name]
                : null),
            'short_description' => $this->short_description,
            'description' => $this->description,
            'price' => $this->price,
            'offer_price' => $this->offer_price,
            'offer_expires_at' => $this->iso($this->offer_expires_at),
            'effective_price' => $pricing->effectivePrice(),
            'window' => $pricing->window()->value,
            'enrollment_starts_at' => $this->iso($this->enrollment_starts_at),
            'enrollment_ends_at' => $this->iso($this->enrollment_ends_at),
            'class_starts_at' => $this->iso($this->class_starts_at),
            'class_ends_at' => $this->iso($this->class_ends_at),
            'facebook_group_url' => $this->resource->facebook_group_url,
            'banner_url' => $this->banner_url,
            'card_url' => $this->card_url,
            'syllabus_url' => $this->syllabus_url,
            'status' => $this->status->value,
            'is_featured' => $this->is_featured,
            'sort_order' => $this->sort_order,
            'teacher_ids' => $this->whenLoaded('teachers', fn () => $this->teachers->pluck('id')->all()),
            'teachers' => $this->whenLoaded('teachers', fn () => $this->teachers->map(fn ($teacher) => [
                'id' => $teacher->id,
                'name' => $teacher->name,
                'photo_url' => $teacher->photo_url,
            ])->all()),
            'features' => $this->whenLoaded('features', fn () => $this->features->map(fn ($feature) => [
                'text' => $feature->text,
                'icon' => $feature->icon->value,
            ])->all()),
            'payment_form' => $this->whenLoaded('paymentForm', fn () => $this->paymentForm ? [
                'form_no' => $this->paymentForm->form_no,
                'header_description' => $this->paymentForm->header_description,
                'is_active' => $this->paymentForm->is_active,
            ] : null),
            'enrollments_count' => $this->whenCounted('enrollments'),
            'created_at' => $this->iso($this->created_at),
            'updated_at' => $this->iso($this->updated_at),
        ];
    }
}
