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
use Illuminate\Support\Facades\DB;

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

        $student->setAttribute('course_transfers', DB::table('course_transfers as transfers')
            ->join('courses as source', 'source.id', '=', 'transfers.from_course_id')
            ->join('courses as target', 'target.id', '=', 'transfers.to_course_id')
            ->join('users as actor', 'actor.id', '=', 'transfers.admin_id')
            ->where('transfers.user_id', $student->id)->orderByDesc('transfers.id')
            ->get(['transfers.*', 'source.title as from_title', 'target.title as to_title', 'actor.name as admin_name']));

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
            ? __('govjob.admin.student_blocked')
            : __('govjob.admin.student_activated');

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
            'message' => __('govjob.admin.student_password_reset'),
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
            'message' => __('govjob.admin.student_enrolled'),
            'data' => $enrollment->load('course:id,title,slug'),
        ], 201);
    }
}
