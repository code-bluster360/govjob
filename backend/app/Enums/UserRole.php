<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum UserRole: string
{
    use HasValues;

    case Student = 'student';
    case Staff = 'staff';
    case Admin = 'admin';
}
