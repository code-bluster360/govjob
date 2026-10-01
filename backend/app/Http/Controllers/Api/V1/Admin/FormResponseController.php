<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\FormResponse;
use App\Services\EnrollmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class FormResponseController extends Controller
{
    /**
     * List payment submissions with filters (architecture §8).
     */
    public function index(Request $request): JsonResponse
    {
        $responses = FormResponse::query()
            ->with([
                'user:id,name,mobile,facebook_url',
                'course:id,title,slug',
                'paymentMethod:id,name',
                'reviewer:id,name',
                'enrollment:id,form_response_id,fb_joined',
            ])
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->when($request->query('course_id'), fn ($q, $id) => $q->where('course_id', $id))
            ->when($request->query('payment_method_id'), fn ($q, $id) => $q->where('payment_method_id', $id))
            ->when($request->query('form_no'), fn ($q, $formNo) => $q->where('payment_form_id', $formNo))
            ->when($request->query('q'), function ($q, $term) {
                $trimmed = trim($term);
                $q->where(function ($sub) use ($trimmed) {
                    $sub->where('transaction_id', 'like', "%{$trimmed}%")
                        ->orWhere('sender_number', 'like', "%{$trimmed}%")
                        ->orWhere('name', 'like', "%{$trimmed}%")
                        ->orWhereHas('user', fn ($u) => $u->where('mobile', 'like', "%{$trimmed}%")->orWhere('name', 'like', "%{$trimmed}%"));
                });
            })
            ->latest('id')
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100))
            ->withQueryString();

        return response()->json($responses);
    }

    public function show(int $id): JsonResponse
    {
        $response = FormResponse::query()
            ->with([
                'user:id,name,mobile,facebook_url,created_at',
                'course:id,title,slug,price,offer_price',
                'paymentMethod:id,name,account_number,account_type',
                'reviewer:id,name',
                'enrollment',
                'reviewEvents.actor:id,name',
            ])
            ->findOrFail($id);

        return response()->json(['data' => $response]);
    }

    /**
     * Stream private screenshot file with auth check (architecture §9).
     */
    public function screenshot(int $id): StreamedResponse
    {
        $response = FormResponse::query()->findOrFail($id);

        if (! $response->screenshot_path || ! Storage::disk('local')->exists($response->screenshot_path)) {
            throw new NotFoundHttpException('স্ক্রিনশট ফাইলটি খুঁজে পাওয়া যায়নি।');
        }

        return Storage::disk('local')->response($response->screenshot_path);
    }

    /**
     * Audit review history for a response (architecture §6.5).
     */
    public function reviewEvents(int $id): JsonResponse
    {
        $response = FormResponse::query()->findOrFail($id);
        $events = $response->reviewEvents()->with('actor:id,name,role')->get();

        return response()->json(['data' => $events]);
    }

    /**
     * Correct declared amount while pending (architecture §6.5).
     */
    public function updateAmount(Request $request, int $id, EnrollmentService $enrollments): JsonResponse
    {
        $request->validate([
            'amount' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $response = FormResponse::query()->findOrFail($id);

        $updated = $enrollments->correctAmount(
            response: $response,
            actor: $request->user(),
            newAmount: (int) $request->input('amount'),
            reason: (string) $request->input('reason'),
        );

        return response()->json([
            'message' => 'টাকার পরিমাণ সফলভাবে সংশোধন করা হয়েছে।',
            'data' => $updated,
        ]);
    }

    public function approve(Request $request, int $id, EnrollmentService $enrollments): JsonResponse
    {
        $response = FormResponse::query()->findOrFail($id);
        $updated = $enrollments->approve($response, $request->user());

        return response()->json([
            'message' => 'পেমেন্ট সফলভাবে অনুমোদিত হয়েছে এবং শিক্ষার্থী কোর্সে যুক্ত হয়েছে।',
            'data' => $updated,
        ]);
    }

    public function reject(Request $request, int $id, EnrollmentService $enrollments): JsonResponse
    {
        $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $response = FormResponse::query()->findOrFail($id);
        $updated = $enrollments->reject($response, $request->user(), (string) $request->input('reason'));

        return response()->json([
            'message' => 'পেমেন্ট আবেদন প্রত্যাখ্যাত হয়েছে।',
            'data' => $updated,
        ]);
    }

    /**
     * Unapprove payment (admin only).
     */
    public function unapprove(Request $request, int $id, EnrollmentService $enrollments): JsonResponse
    {
        $response = FormResponse::query()->findOrFail($id);
        $updated = $enrollments->unapprove($response, $request->user());

        return response()->json([
            'message' => 'পেমেন্ট আন-অ্যাপ্রুভ করা হয়েছে এবং সংশ্লিষ্ট ভর্তি বাতিল হয়েছে।',
            'data' => $updated,
        ]);
    }
}
