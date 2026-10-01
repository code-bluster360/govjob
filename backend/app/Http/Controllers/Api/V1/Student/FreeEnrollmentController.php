<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Services\EnrollmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FreeEnrollmentController extends Controller
{
    public function __invoke(Request $request, string $slug, EnrollmentService $enrollments): JsonResponse
    {
        $course = Course::query()->published()->where('slug', $slug)->firstOrFail();
        $student = $request->user();

        $enrollment = $enrollments->enrollFree($student, $course);

        return response()->json([
            'message' => 'আপনি সফলভাবে ফ্রি কোর্সে ভর্তি হয়েছেন।',
            'id' => $enrollment->id,
            'course' => [
                'id' => $course->id,
                'slug' => $course->slug,
                'title' => $course->title,
                'facebook_group_url' => $course->facebook_group_url,
            ],
        ], 201);
    }
}
