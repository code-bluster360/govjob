<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\User;
use App\Services\EnrollmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentManagementController extends Controller
{
    /**
     * List students with filtering and pagination (architecture §8).
     */
    public function index(Request $request): JsonResponse
    {
        $students = User::query()
            ->where('role', UserRole::Student)
            ->with(['preparations:id,name'])
            ->withCount(['enrollments', 'formResponses'])
            ->when($request->query('q'), function ($q, $term) {
                $trimmed = trim($term);
                $q->where(fn ($sub) => $sub->where('name', 'like', "%{$trimmed}%")->orWhere('mobile', 'like', "%{$trimmed}%"));
            })
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->when($request->query('course_id'), fn ($q, $id) => $q->whereHas('enrollments', fn ($e) => $e->where('course_id', $id)))
            ->latest('id')
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100))
            ->withQueryString();

        return response()->json($students);
    }

    /**
     * Detailed student view with full enrollment and payment history.
     */
    public function show(int $id): JsonResponse
    {
        $student = User::query()
            ->where('role', UserRole::Student)
            ->with([
                'preparations:id,name,slug',
                'enrollments' => fn ($q) => $q->with('course:id,title,slug')->latest('enrolled_at'),
                'formResponses' => fn ($q) => $q->with(['course:id,title,slug', 'paymentMethod:id,name'])->latest('id'),
            ])
            ->findOrFail($id);

        return response()->json(['data' => $student]);
    }

    /**
     * Toggle student status: active <-> blocked (admin only).
     */
    public function toggleBlock(Request $request, int $id): JsonResponse
    {
        $student = User::query()->where('role', UserRole::Student)->findOrFail($id);

        $student->status = $student->status === UserStatus::Active ? UserStatus::Blocked : UserStatus::Active;
        $student->save();

        $message = $student->status === UserStatus::Blocked
            ? 'শিক্ষার্থীর অ্যাকাউন্ট সাময়িকভাবে ব্লক করা হয়েছে।'
            : 'শিক্ষার্থীর অ্যাকাউন্ট সক্রিয় করা হয়েছে।';

        return response()->json([
            'message' => $message,
            'status' => $student->status->value,
        ]);
    }

    /**
     * Admin reset password for student (admin only).
     */
    public function resetPassword(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'password' => ['required', 'string', 'min:8'],
        ]);

        $student = User::query()->where('role', UserRole::Student)->findOrFail($id);
        $student->password = $request->input('password');
        $student->save();

        return response()->json([
            'message' => 'শিক্ষার্থীর পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।',
        ]);
    }

    /**
     * Manual course enrollment with paid amount and note (admin only).
     */
    public function manualEnroll(Request $request, int $id, EnrollmentService $enrollments): JsonResponse
    {
        $request->validate([
            'course_id' => ['required', 'integer', 'exists:courses,id'],
            'paid_amount' => ['required', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $student = User::query()->where('role', UserRole::Student)->findOrFail($id);
        $course = Course::query()->findOrFail((int) $request->input('course_id'));

        $enrollment = $enrollments->manualEnroll(
            admin: $request->user(),
            course: $course,
            student: $student,
            paidAmount: (int) $request->input('paid_amount'),
            note: $request->input('note'),
        );

        return response()->json([
            'message' => 'শিক্ষার্থীকে সফলভাবে কোর্সে যুক্ত করা হয়েছে।',
            'data' => $enrollment->load('course:id,title,slug'),
        ], 201);
    }
}
