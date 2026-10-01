<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Preset icons for course highlights (theme.md §5.7).
 */
enum FeatureIcon: string
{
    use HasValues;

    case Live = 'live';
    case Exam = 'exam';
    case Sheet = 'sheet';
    case Solve = 'solve';
    case Video = 'video';
    case Pdf = 'pdf';
    case Support = 'support';
    case Check = 'check';
}
