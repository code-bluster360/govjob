<?php

namespace App\Models;

use App\Enums\ResponseStatus;
use Database\Factories\FormResponseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * A student's payment submission. Status and review fields are changed only by
 * EnrollmentService; the generated columns (active_transaction_id, pending_course_id)
 * are maintained by the database.
 */
#[Fillable([
    'payment_form_id', 'course_id', 'user_id', 'name', 'payment_method_id',
    'sender_number', 'transaction_id', 'amount', 'expected_amount', 'screenshot_path',
])]
class FormResponse extends Model
{
    /** @use HasFactory<FormResponseFactory> */
    use HasFactory;

    protected $attributes = [
        'status' => 'pending',
    ];

    protected function casts(): array
    {
        return [
            'status' => ResponseStatus::class,
            'amount' => 'integer',
            'expected_amount' => 'integer',
            'reviewed_at' => 'datetime',
        ];
    }

    public function paymentForm(): BelongsTo
    {
        return $this->belongsTo(PaymentForm::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function paymentMethod(): BelongsTo
    {
        return $this->belongsTo(PaymentMethod::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function enrollment(): HasOne
    {
        return $this->hasOne(Enrollment::class);
    }

    public function reviewEvents(): HasMany
    {
        return $this->hasMany(PaymentReviewEvent::class)->orderBy('id');
    }
}
