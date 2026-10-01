<?php

namespace App\Http\Requests\Admin;

use App\Enums\PaymentAccountType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PaymentMethodRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $number = $this->input('account_number');

        if (is_string($number)) {
            // Accept Bangla digits, spaces and dashes; store digits only
            $digits = preg_replace('/\D+/u', '', strtr($number, array_combine(
                ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
                ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
            )));
            $this->merge(['account_number' => $digits === '' ? null : $digits]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:50'],
            // bKash/Nagad: 11-digit mobile number. Rocket: 12 digits (mobile + check digit).
            'account_number' => [
                Rule::requiredIf(fn () => $this->boolean('is_active')),
                'nullable', 'regex:/^01[3-9]\d{8,9}$/',
            ],
            'account_type' => ['required', Rule::enum(PaymentAccountType::class)],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('govjob.uploads.logo_kb')],
            'remove_logo' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65535'],
        ];
    }
}
