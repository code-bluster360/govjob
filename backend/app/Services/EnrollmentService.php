<?php

namespace App\Services;

use App\Enums\EnrollmentSource;
use App\Enums\EnrollmentWindow;
use App\Enums\ResponseStatus;
use App\Enums\ReviewAction;
use App\Enums\UserRole;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FormResponse;
use App\Models\PaymentMethod;
use App\Models\PaymentReviewEvent;
use App\Models\User;
use App\Support\Mobile;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/**
 * Single source of truth for payment submissions, review transitions,
 * enrollments, and Facebook group join tracking (architecture §6.5).
 */
class EnrollmentService
{
    public function __construct(
        private readonly MediaService $media,
    ) {}

    /**
     * Submit a student payment for review (architecture §6.5).
     *
     * @param  array<string, mixed>  $data
     *
     * @throws ValidationException
     */
    public function submitPayment(User $student, Course $course, array $data, UploadedFile $screenshot): FormResponse
    {
        if ($student->role !== UserRole::Student || ! $student->isActive()) {
            throw new AccessDeniedHttpException('শুধুমাত্র সক্রিয় শিক্ষার্থীরা পেমেন্ট জমা দিতে পারবেন।');
        }

        if (! $course->isPublished()) {
            throw new UnprocessableEntityHttpException('কোর্সটি বর্তমানে উপলব্ধ নয়।');
        }

        if ($course->pricing()->window() !== EnrollmentWindow::Open) {
            throw new UnprocessableEntityHttpException('এই কোর্সে বর্তমানে ভর্তি বন্ধ আছে।');
        }

        if ($course->isFree()) {
            throw new UnprocessableEntityHttpException('এটি একটি ফ্রি কোর্স। ফ্রিতে ভর্তি বাটনে ক্লিক করুন।');
        }

        if ($course->isEnrolled($student)) {
            throw new UnprocessableEntityHttpException('আপনি ইতিমধ্যে এই কোর্সে ভর্তি আছেন।');
        }

        $paymentForm = $course->paymentForm;
        if (! $paymentForm || ! $paymentForm->is_active) {
            throw new UnprocessableEntityHttpException('এই কোর্সের পেমেন্ট ফর্ম বর্তমানে বন্ধ আছে।');
        }

        $method = PaymentMethod::query()->usable()->find($data['payment_method_id']);
        if (! $method) {
            throw ValidationException::withMessages([
                'payment_method_id' => ['নির্বাচিত পেমেন্ট মাধ্যমটি সক্রিয় নয়।'],
            ]);
        }

        $normalizedSender = Mobile::normalize($data['sender_number']);
        if (! $normalizedSender) {
            throw ValidationException::withMessages([
                'sender_number' => [__('validation.bd_mobile')],
            ]);
        }

        $cleanTrxId = strtoupper(trim((string) $data['transaction_id']));
        $amount = (int) $data['amount'];
        if ($amount <= 0) {
            throw ValidationException::withMessages([
                'amount' => ['সঠিক টাকার পরিমাণ দিন।'],
            ]);
        }

        // Check for existing pending response for this student & course
        $hasPending = FormResponse::query()
            ->where('user_id', $student->id)
            ->where('course_id', $course->id)
            ->where('status', ResponseStatus::Pending)
            ->exists();

        if ($hasPending) {
            throw ValidationException::withMessages([
                'course' => ['এই কোর্সের জন্য আপনার একটি পেমেন্ট ইতিমধ্যে পর্যালোচনার অধীনে আছে।'],
            ]);
        }

        // Pre-check transaction ID uniqueness for this method across pending/approved responses
        $trxInUse = FormResponse::query()
            ->where('payment_method_id', $method->id)
            ->where('transaction_id', $cleanTrxId)
            ->whereIn('status', [ResponseStatus::Pending, ResponseStatus::Approved])
            ->exists();

        if ($trxInUse) {
            throw ValidationException::withMessages([
                'transaction_id' => ['এই ট্রানজেকশন আইডি ইতিমধ্যে ব্যবহৃত হয়েছে।'],
            ]);
        }

        $expectedAmount = $course->pricing()->effectivePrice();
        $screenshotPath = $this->media->storePaymentScreenshot($screenshot);

        try {
            return DB::transaction(function () use (
                $paymentForm, $course, $student, $data, $method,
                $normalizedSender, $cleanTrxId, $amount, $expectedAmount, $screenshotPath
            ) {
                return FormResponse::query()->create([
                    'payment_form_id' => $paymentForm->id,
                    'course_id' => $course->id,
                    'user_id' => $student->id,
                    'name' => trim((string) $data['name']),
                    'payment_method_id' => $method->id,
                    'sender_number' => $normalizedSender,
                    'transaction_id' => $cleanTrxId,
                    'amount' => $amount,
                    'expected_amount' => $expectedAmount,
                    'screenshot_path' => $screenshotPath,
                    'status' => ResponseStatus::Pending,
                ]);
            });
        } catch (QueryException $e) {
            // Clean up stored private screenshot on conflict
            $this->media->deletePrivate($screenshotPath);

            // Handle MariaDB generated unique index duplicate error codes
            if ($e->getCode() === '23000') {
                throw ValidationException::withMessages([
                    'transaction_id' => ['এই ট্রানজেকশন আইডি বা আবেদন ইতিমধ্যে জমা পড়েছে।'],
                ]);
            }

            throw $e;
        }
    }

    /**
     * Instantly enroll a student in a free (৳0) course.
     */
    public function enrollFree(User $student, Course $course): Enrollment
    {
        if ($student->role !== UserRole::Student || ! $student->isActive()) {
            throw new AccessDeniedHttpException('শুধুমাত্র শিক্ষার্থীরা ভর্তি হতে পারবেন।');
        }

        if (! $course->isPublished()) {
            throw new UnprocessableEntityHttpException('কোর্সটি বর্তমানে উপলব্ধ নয়।');
        }

        if (! $course->isFree()) {
            throw new UnprocessableEntityHttpException('এটি একটি পেইড কোর্স। চেকআউটের মাধ্যমে ভর্তি হোন।');
        }

        if ($course->pricing()->window() !== EnrollmentWindow::Open) {
            throw new UnprocessableEntityHttpException('এই কোর্সে বর্তমানে ভর্তি বন্ধ আছে।');
        }

        if ($course->isEnrolled($student)) {
            throw new UnprocessableEntityHttpException('আপনি ইতিমধ্যে এই কোর্সে ভর্তি আছেন।');
        }

        return DB::transaction(function () use ($student, $course) {
            return Enrollment::query()->create([
                'user_id' => $student->id,
                'course_id' => $course->id,
                'source' => EnrollmentSource::Free,
                'paid_amount' => 0,
                'enrolled_at' => now(),
                'fb_joined' => false,
            ]);
        });
    }

    /**
     * Approve a pending payment response, creating an enrollment (architecture §6.5).
     */
    public function approve(FormResponse $response, User $actor): FormResponse
    {
        if (! $actor->isStaffOrAdmin()) {
            throw new AccessDeniedHttpException(__('auth.forbidden'));
        }

        return DB::transaction(function () use ($response, $actor) {
            // Consistent row locking: User -> FormResponse -> Enrollment
            User::query()->where('id', $response->user_id)->lockForUpdate()->first();
            $lockedResponse = FormResponse::query()->where('id', $response->id)->lockForUpdate()->firstOrFail();

            // Idempotent: already approved
            if ($lockedResponse->status === ResponseStatus::Approved) {
                return $lockedResponse;
            }

            if ($lockedResponse->status !== ResponseStatus::Pending) {
                throw new UnprocessableEntityHttpException(__('govjob.enrollment.approve_only_pending'));
            }

            // Check if student has another enrollment for this course
            $existingEnrollment = Enrollment::query()
                ->where('user_id', $lockedResponse->user_id)
                ->where('course_id', $lockedResponse->course_id)
                ->lockForUpdate()
                ->first();

            if ($existingEnrollment) {
                throw new ConflictHttpException(__('govjob.enrollment.already_enrolled_other'));
            }

            $lockedResponse->status = ResponseStatus::Approved;
            $lockedResponse->reviewed_by = $actor->id;
            $lockedResponse->reviewed_at = now();
            $lockedResponse->rejection_reason = null;
            $lockedResponse->save();

            Enrollment::query()->create([
                'user_id' => $lockedResponse->user_id,
                'course_id' => $lockedResponse->course_id,
                'source' => EnrollmentSource::Payment,
                'form_response_id' => $lockedResponse->id,
                'paid_amount' => $lockedResponse->amount,
                'enrolled_at' => now(),
                'granted_by' => $actor->id,
                'fb_joined' => false,
            ]);

            PaymentReviewEvent::query()->create([
                'form_response_id' => $lockedResponse->id,
                'actor_id' => $actor->id,
                'action' => ReviewAction::Approve,
                'from_status' => ResponseStatus::Pending,
                'to_status' => ResponseStatus::Approved,
                'old_amount' => $lockedResponse->amount,
                'new_amount' => $lockedResponse->amount,
            ]);

            return $lockedResponse->load(['enrollment', 'user', 'course', 'paymentMethod']);
        });
    }

    /**
     * Reject a pending payment with a required reason (architecture §6.5).
     */
    public function reject(FormResponse $response, User $actor, string $reason): FormResponse
    {
        if (! $actor->isStaffOrAdmin()) {
            throw new AccessDeniedHttpException(__('auth.forbidden'));
        }

        $cleanReason = trim($reason);
        if ($cleanReason === '') {
            throw ValidationException::withMessages([
                'reason' => [__('govjob.enrollment.reject_reason_required')],
            ]);
        }

        return DB::transaction(function () use ($response, $actor, $cleanReason) {
            $lockedResponse = FormResponse::query()->where('id', $response->id)->lockForUpdate()->firstOrFail();

            if ($lockedResponse->status === ResponseStatus::Rejected) {
                return $lockedResponse;
            }

            if ($lockedResponse->status === ResponseStatus::Approved) {
                throw new UnprocessableEntityHttpException(__('govjob.enrollment.reject_approved'));
            }

            $lockedResponse->status = ResponseStatus::Rejected;
            $lockedResponse->reviewed_by = $actor->id;
            $lockedResponse->reviewed_at = now();
            $lockedResponse->rejection_reason = $cleanReason;
            $lockedResponse->save();

            PaymentReviewEvent::query()->create([
                'form_response_id' => $lockedResponse->id,
                'actor_id' => $actor->id,
                'action' => ReviewAction::Reject,
                'from_status' => ResponseStatus::Pending,
                'to_status' => ResponseStatus::Rejected,
                'reason' => $cleanReason,
            ]);

            return $lockedResponse->load(['user', 'course', 'paymentMethod']);
        });
    }

    /**
     * Unapprove an approved payment (admin only), deleting the linked enrollment.
     */
    public function unapprove(FormResponse $response, User $admin): FormResponse
    {
        if (! $admin->isAdmin()) {
            throw new AccessDeniedHttpException(__('auth.forbidden'));
        }

        return DB::transaction(function () use ($response, $admin) {
            User::query()->where('id', $response->user_id)->lockForUpdate()->first();
            $lockedResponse = FormResponse::query()->where('id', $response->id)->lockForUpdate()->firstOrFail();

            if ($lockedResponse->status === ResponseStatus::Pending) {
                return $lockedResponse;
            }

            if ($lockedResponse->status !== ResponseStatus::Approved) {
                throw new UnprocessableEntityHttpException(__('govjob.enrollment.unapprove_only_approved'));
            }

            $transferredEnrollment = Enrollment::where('form_response_id', $lockedResponse->id)->first();
            if ($transferredEnrollment && DB::table('course_transfers')->where('enrollment_id', $transferredEnrollment->id)->exists()) {
                throw new ConflictHttpException('This payment belongs to a transferred enrollment. It cannot be unapproved through the original payment request.');
            }

            // Remove the linked enrollment only
            Enrollment::query()->where('form_response_id', $lockedResponse->id)->delete();

            $lockedResponse->status = ResponseStatus::Pending;
            $lockedResponse->reviewed_by = null;
            $lockedResponse->reviewed_at = null;
            $lockedResponse->save();

            PaymentReviewEvent::query()->create([
                'form_response_id' => $lockedResponse->id,
                'actor_id' => $admin->id,
                'action' => ReviewAction::Unapprove,
                'from_status' => ResponseStatus::Approved,
                'to_status' => ResponseStatus::Pending,
            ]);

            return $lockedResponse->load(['user', 'course', 'paymentMethod']);
        });
    }

    /**
     * Correct the declared amount of a pending response with a required reason.
     */
    public function correctAmount(FormResponse $response, User $actor, int $newAmount, string $reason): FormResponse
    {
        if (! $actor->isStaffOrAdmin()) {
            throw new AccessDeniedHttpException(__('auth.forbidden'));
        }

        if ($newAmount <= 0) {
            throw ValidationException::withMessages(['amount' => [__('govjob.enrollment.amount_invalid')]]);
        }

        $cleanReason = trim($reason);
        if ($cleanReason === '') {
            throw ValidationException::withMessages(['reason' => [__('govjob.enrollment.correct_reason_required')]]);
        }

        return DB::transaction(function () use ($response, $actor, $newAmount, $cleanReason) {
            $lockedResponse = FormResponse::query()->where('id', $response->id)->lockForUpdate()->firstOrFail();

            if ($lockedResponse->status !== ResponseStatus::Pending) {
                throw new UnprocessableEntityHttpException(__('govjob.enrollment.correct_only_pending'));
            }

            $oldAmount = $lockedResponse->amount;
            $lockedResponse->amount = $newAmount;
            $lockedResponse->save();

            PaymentReviewEvent::query()->create([
                'form_response_id' => $lockedResponse->id,
                'actor_id' => $actor->id,
                'action' => ReviewAction::CorrectAmount,
                'from_status' => ResponseStatus::Pending,
                'to_status' => ResponseStatus::Pending,
                'old_amount' => $oldAmount,
                'new_amount' => $newAmount,
                'reason' => $cleanReason,
            ]);

            return $lockedResponse;
        });
    }

    /**
     * Toggle a student's Facebook group join status on an enrollment.
     */
    public function toggleFbJoined(Enrollment $enrollment, User $actor, bool $joined): Enrollment
    {
        if (! $actor->isStaffOrAdmin()) {
            throw new AccessDeniedHttpException(__('auth.forbidden'));
        }

        $enrollment->fb_joined = $joined;
        $enrollment->fb_joined_at = $joined ? now() : null;
        $enrollment->fb_marked_by = $joined ? $actor->id : null;
        $enrollment->save();

        return $enrollment;
    }

    /**
     * Manually enroll a student in a course (admin only, for offline/cash payments).
     */
    public function manualEnroll(User $admin, Course $course, User $student, int $paidAmount, ?string $note): Enrollment
    {
        if (! $admin->isAdmin()) {
            throw new AccessDeniedHttpException(__('auth.forbidden'));
        }

        if ($student->role !== UserRole::Student) {
            throw new UnprocessableEntityHttpException(__('govjob.enrollment.only_students'));
        }

        if ($course->isEnrolled($student)) {
            throw new ConflictHttpException(__('govjob.enrollment.already_enrolled'));
        }

        return DB::transaction(function () use ($admin, $course, $student, $paidAmount, $note) {
            return Enrollment::query()->create([
                'user_id' => $student->id,
                'course_id' => $course->id,
                'source' => EnrollmentSource::Manual,
                'paid_amount' => max(0, $paidAmount),
                'note' => $note ? trim($note) : null,
                'granted_by' => $admin->id,
                'enrolled_at' => now(),
                'fb_joined' => false,
            ]);
        });
    }
}
