<?php

namespace App\Rules;

use App\Support\Mobile;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class BdMobile implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (Mobile::normalize($value) === null) {
            $fail('validation.bd_mobile')->translate();
        }
    }
}
