<?php

namespace App\Models;

use App\Enums\ResponseStatus;
use App\Enums\ReviewAction;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Append-only audit record of a review action on a payment submission.
 */
#[Fillable([
    'form_response_id', 'actor_id', 'action', 'from_status', 'to_status', 'old_amount', 'new_amount', 'reason',
])]
class PaymentReviewEvent extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'action' => ReviewAction::class,
            'from_status' => ResponseStatus::class,
            'to_status' => ResponseStatus::class,
            'old_amount' => 'integer',
            'new_amount' => 'integer',
        ];
    }

    public function formResponse(): BelongsTo
    {
        return $this->belongsTo(FormResponse::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
