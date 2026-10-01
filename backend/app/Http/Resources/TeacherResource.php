<?php

namespace App\Http\Resources;

use App\Models\Teacher;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Teacher
 */
class TeacherResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'designation' => $this->designation,
            'qualifications' => $this->qualifications ?? [],
            'bio' => $this->bio,
            'photo_url' => $this->photo_url,
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
            'courses_count' => $this->whenCounted('courses'),
        ];
    }
}
