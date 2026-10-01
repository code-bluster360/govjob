<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Whether a course currently accepts enrollments (architecture §6.2).
 */
enum EnrollmentWindow: string
{
    use HasValues;

    case NotOpen = 'not_open';
    case Open = 'open';
    case Closed = 'closed';
}
