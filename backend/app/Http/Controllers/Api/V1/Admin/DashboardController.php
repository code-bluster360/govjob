<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\ResponseStatus;
use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FormResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Admin/staff dashboard stats (architecture §7.5, §8).
     * Total revenue is strictly visible to admins only.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $stats = [
            'total_courses' => Course::query()->published()->count(),
            'pending_payments' => FormResponse::query()->where('status', ResponseStatus::Pending)->count(),
            'total_enrollments' => Enrollment::query()->count(),
            'pending_fb_joined' => Enrollment::query()->where('fb_joined', false)->count(),
            'sms_bypass_active' => config('sms.driver') === 'bypass',
            // Revenue is an admin-only capability (architecture §7.5)
            'total_revenue' => $user->isAdmin() ? (int) Enrollment::query()->sum('paid_amount') : null,
        ];

        return response()->json($stats);
    }
}
