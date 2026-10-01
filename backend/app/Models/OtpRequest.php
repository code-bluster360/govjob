<?php

namespace App\Models;

use App\Enums\OtpPurpose;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'mobile', 'purpose', 'code_hash', 'attempts', 'expires_at', 'verified_at',
    'token_hash', 'token_expires_at', 'consumed_at', 'ip',
])]
class OtpRequest extends Model
{
    protected function casts(): array
    {
        return [
            'purpose' => OtpPurpose::class,
            'attempts' => 'integer',
            'expires_at' => 'datetime',
            'verified_at' => 'datetime',
            'token_expires_at' => 'datetime',
            'consumed_at' => 'datetime',
        ];
    }
}
