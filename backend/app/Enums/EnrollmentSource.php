<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum EnrollmentSource: string
{
    use HasValues;

    case Payment = 'payment';
    case Free = 'free';
    case Manual = 'manual';
}
