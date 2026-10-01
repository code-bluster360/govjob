<?php

namespace App\Models;

use App\Services\SettingsService;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * The single payment form of a course. Its auto-increment id (starting at 101)
 * is the human-facing form number.
 */
#[Fillable(['course_id', 'header_description', 'is_active'])]
class PaymentForm extends Model
{
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function formResponses(): HasMany
    {
        return $this->hasMany(FormResponse::class);
    }

    protected function formNo(): Attribute
    {
        return Attribute::get(fn () => $this->id);
    }

    /** The header shown at checkout: the course's own text, or the Settings default (architecture §6.8). */
    public function resolvedHeaderDescription(): ?string
    {
        return $this->header_description
            ?? app(SettingsService::class)->get('checkout.default_form_header');
    }
}
