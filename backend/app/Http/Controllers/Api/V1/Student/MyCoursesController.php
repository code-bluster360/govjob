<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyCoursesController extends Controller
{
    /**
     * Enrolled courses for the authenticated student (architecture §8).
     * Includes the Facebook group link for each enrolled course.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $enrollments = Enrollment::query()
            ->where('user_id', $request->user()->id)
            ->with(['course' => fn ($q) => $q->with(['category', 'teachers'])])
            ->latest('enrolled_at')
            ->get()
            ->map(fn (Enrollment $enrollment) => [
                'id' => $enrollment->id,
                'enrolled_at' => $enrollment->enrolled_at?->toIso8601String(),
                'source' => $enrollment->source->value,
                'paid_amount' => $enrollment->paid_amount,
                'fb_joined' => $enrollment->fb_joined,
                'course' => [
                    'id' => $enrollment->course->id,
                    'title' => $enrollment->course->title,
                    'slug' => $enrollment->course->slug,
                    'banner_url' => $enrollment->course->banner_urls['card'] ?? $enrollment->course->banner_url,
                    'facebook_group_url' => $enrollment->course->facebook_group_url,
                    'class_starts_at' => $enrollment->course->class_starts_at?->toIso8601String(),
                    'class_ends_at' => $enrollment->course->class_ends_at?->toIso8601String(),
                    'category' => $enrollment->course->category ? [
                        'id' => $enrollment->course->category->id,
                        'name' => $enrollment->course->category->name,
                        'slug' => $enrollment->course->category->slug,
                    ] : null,
                ],
            ]);

        return response()->json(['data' => $enrollments]);
    }
}
