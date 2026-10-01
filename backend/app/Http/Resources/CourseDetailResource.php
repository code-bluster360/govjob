<?php

namespace App\Http\Resources;

use App\Models\Course;
use Illuminate\Http\Request;

/**
 * Public course detail. Adds the Facebook group link only for admin/staff and
 * students enrolled in this course (architecture §6.4).
 *
 * @mixin Course
 */
class CourseDetailResource extends CourseResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user('sanctum');

        return array_merge(parent::toArray($request), [
            'description' => $this->description,
            'syllabus_url' => $this->syllabus_url,
            'features' => $this->features->map(fn ($feature) => [
                'text' => $feature->text,
                'icon' => $feature->icon->value,
            ])->all(),
            'teachers' => TeacherResource::collection($this->teachers),
            'viewer' => $user ? [
                'is_enrolled' => $this->resource->isEnrolled($user),
            ] : null,
            'facebook_group_url' => $this->when(
                $this->resource->canSeeGroupLink($user),
                fn () => $this->resource->facebook_group_url,
            ),
        ]);
    }
}
