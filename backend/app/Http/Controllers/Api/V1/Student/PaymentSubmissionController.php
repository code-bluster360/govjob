<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\SubmitPaymentRequest;
use App\Models\Course;
use App\Services\EnrollmentService;
use Illuminate\Http\JsonResponse;

class PaymentSubmissionController extends Controller
{
    public function __invoke(SubmitPaymentRequest $request, string $slug, EnrollmentService $enrollments): JsonResponse
    {
        $course = Course::query()->published()->where('slug', $slug)->firstOrFail();
        $student = $request->user();

        $response = $enrollments->submitPayment(
            student: $student,
            course: $course,
            data: $request->validated(),
            screenshot: $request->file('screenshot'),
        );

        return response()->json([
            'message' => 'আপনার পেমেন্ট সফলভাবে জমা হয়েছে। পর্যালোচনার পর অনুমোদন করা হবে।',
            'id' => $response->id,
            'status' => $response->status->value,
            'transaction_id' => $response->transaction_id,
        ], 201);
    }
}
