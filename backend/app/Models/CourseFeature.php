<?php

namespace App\Models;

use App\Enums\FeatureIcon;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A course highlight line ("১৫টি লাইভ টিউটোরিয়াল") with a preset icon.
 */
#[Fillable(['text', 'icon', 'sort_order'])]
class CourseFeature extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'icon' => FeatureIcon::class,
            'sort_order' => 'integer',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }
}
