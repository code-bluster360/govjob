<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum ReviewAction: string
{
    use HasValues;

    case Approve = 'approve';
    case Reject = 'reject';
    case Unapprove = 'unapprove';
    case CorrectAmount = 'correct_amount';
}
