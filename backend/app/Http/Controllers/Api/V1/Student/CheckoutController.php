<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Enums\EnrollmentWindow;
use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\PaymentMethod;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class CheckoutController extends Controller
{
    /**
     * Checkout details for a course (architecture §6.8, §8).
     * Returns the resolved header description, expected amount, and active payment
     * methods with their receiving numbers.
     */
    public function __invoke(Request $request, string $slug, SettingsService $settings): JsonResponse
    {
        $course = Course::query()->published()->where('slug', $slug)->firstOrFail();
        $student = $request->user();

        if ($course->isFree()) {
            throw new UnprocessableEntityHttpException('এটি একটি ফ্রি কোর্স।');
        }

        if ($course->isEnrolled($student)) {
            throw new UnprocessableEntityHttpException('আপনি ইতিমধ্যে এই কোর্সে ভর্তি আছেন।');
        }

        if ($course->pricing()->window() !== EnrollmentWindow::Open) {
            throw new UnprocessableEntityHttpException('এই কোর্সে বর্তমানে ভর্তি বন্ধ আছে।');
        }

        $paymentForm = $course->paymentForm;
        if (! $paymentForm || ! $paymentForm->is_active) {
            throw new UnprocessableEntityHttpException('এই কোর্সের পেমেন্ট ফর্ম বর্তমানে বন্ধ আছে।');
        }

        // Resolved header description: course's own, or default from Settings
        $resolvedHeader = $paymentForm->header_description ?: $settings->get('checkout.default_form_header');

        $paymentMethods = PaymentMethod::query()->usable()->ordered()->get()->map(fn (PaymentMethod $method) => [
            'id' => $method->id,
            'name' => $method->name,
            'slug' => $method->slug,
            'account_number' => $method->account_number,
            'account_type' => $method->account_type?->value,
            'instructions' => $method->instructions,
            'logo_url' => $method->logo_url,
        ]);

        return response()->json([
            'course' => [
                'id' => $course->id,
                'title' => $course->title,
                'slug' => $course->slug,
                'price' => $course->price,
                'offer_price' => $course->offer_price,
                'effective_price' => $course->pricing()->effectivePrice(),
            ],
            'form_no' => $paymentForm->id,
            'header_description' => $resolvedHeader,
            'payment_form' => [
                'id' => $paymentForm->id,
                'form_no' => $paymentForm->id,
                'header_description' => $resolvedHeader,
                'is_active' => $paymentForm->is_active,
            ],
            'expected_amount' => $course->pricing()->effectivePrice(),
            'payment_methods' => $paymentMethods,
        ]);
    }
}
