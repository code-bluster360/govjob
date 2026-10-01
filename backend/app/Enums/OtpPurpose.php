<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum OtpPurpose: string
{
    use HasValues;

    case Signup = 'signup';
    case PasswordReset = 'password_reset';
}
