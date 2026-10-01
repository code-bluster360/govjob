<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Services\EnrollmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EnrollmentController extends Controller
{
    /**
     * List enrollments with FB joined checklist (architecture §8).
     */
    public function index(Request $request): JsonResponse
    {
        $enrollments = Enrollment::query()
            ->with([
                'user:id,name,mobile,facebook_url',
                'course:id,title,slug',
                'formResponse:id,transaction_id,amount,payment_method_id',
            ])
            ->when($request->query('course_id'), fn ($q, $id) => $q->where('course_id', $id))
            ->when($request->has('fb_joined') && $request->query('fb_joined') !== '', function ($q) use ($request) {
                $q->where('fb_joined', filter_var($request->query('fb_joined'), FILTER_VALIDATE_BOOLEAN));
            })
            ->when($request->query('q'), function ($q, $term) {
                $trimmed = trim($term);
                $q->where(function ($sub) use ($trimmed) {
                    $sub->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$trimmed}%")->orWhere('mobile', 'like', "%{$trimmed}%"))
                        ->orWhereHas('course', fn ($c) => $c->where('title', 'like', "%{$trimmed}%"));
                });
            })
            ->latest('enrolled_at')
            ->paginate(min(max((int) $request->query('per_page', 25), 1), 100))
            ->withQueryString();

        return response()->json($enrollments);
    }

    /**
     * Toggle the student's Facebook group join status (architecture §6.5).
     */
    public function updateFbJoined(Request $request, int $id, EnrollmentService $enrollments): JsonResponse
    {
        $request->validate([
            'fb_joined' => ['required', 'boolean'],
        ]);

        $enrollment = Enrollment::query()->findOrFail($id);
        $updated = $enrollments->toggleFbJoined(
            enrollment: $enrollment,
            actor: $request->user(),
            joined: (bool) $request->input('fb_joined'),
        );

        return response()->json([
            'message' => 'ফেসবুক গ্রুপ জয়েন স্ট্যাটাস আপডেট হয়েছে।',
            'data' => $updated,
        ]);
    }
}
