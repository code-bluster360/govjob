<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Controllers\Controller;
use App\Models\FormResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyPaymentsController extends Controller
{
    /**
     * Payment submissions for the authenticated student (architecture §8).
     */
    public function __invoke(Request $request): JsonResponse
    {
        $payments = FormResponse::query()
            ->where('user_id', $request->user()->id)
            ->with(['course:id,title,slug', 'paymentMethod:id,name'])
            ->latest('id')
            ->get()
            ->map(fn (FormResponse $res) => [
                'id' => $res->id,
                'course' => [
                    'id' => $res->course->id,
                    'title' => $res->course->title,
                    'slug' => $res->course->slug,
                ],
                'payment_method' => $res->paymentMethod ? [
                    'id' => $res->paymentMethod->id,
                    'name' => $res->paymentMethod->name,
                ] : null,
                'sender_number' => $res->sender_number,
                'transaction_id' => $res->transaction_id,
                'amount' => $res->amount,
                'expected_amount' => $res->expected_amount,
                'status' => $res->status->value,
                'rejection_reason' => $res->rejection_reason,
                'created_at' => $res->created_at?->toIso8601String(),
                'reviewed_at' => $res->reviewed_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $payments]);
    }
}
