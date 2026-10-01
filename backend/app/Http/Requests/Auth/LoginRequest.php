<?php

namespace App\Http\Requests\Auth;

use App\Rules\BdMobile;
use App\Support\Mobile;
use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge(['mobile' => Mobile::normalize($this->input('mobile')) ?? $this->input('mobile')]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'mobile' => ['required', new BdMobile],
            'password' => ['required', 'string', 'max:255'],
            'remember' => ['sometimes', 'boolean'],
        ];
    }
}
