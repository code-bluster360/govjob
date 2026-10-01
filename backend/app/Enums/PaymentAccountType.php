<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum PaymentAccountType: string
{
    use HasValues;

    case Personal = 'personal';
    case Agent = 'agent';
    case Merchant = 'merchant';
}
