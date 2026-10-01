<?php

namespace App\Http\Requests\Auth;

use App\Enums\OtpPurpose;
use App\Rules\BdMobile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VerifyOtpRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'mobile' => ['required', new BdMobile],
            'code' => ['required', 'string'],
            'purpose' => ['required', Rule::in(OtpPurpose::values())],
        ];
    }
}
