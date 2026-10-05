<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentForm;
use Illuminate\Http\JsonResponse;

class PaymentFormController extends Controller
{
    /**
     * List payment forms for dropdown filters [{id, form_no, course_title}] (architecture §8).
     */
    public function __invoke(): JsonResponse
    {
        $forms = PaymentForm::query()
            ->with('course:id,title')
            ->orderBy('id')
            ->get()
            ->map(fn (PaymentForm $form) => [
                'id' => $form->id,
                'form_no' => $form->id,
                'course_title' => $form->course?->title ?? __('govjob.admin.form_no', ['no' => $form->id]),
                'is_active' => $form->is_active,
            ]);

        return response()->json(['data' => $forms]);
    }
}
