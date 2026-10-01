<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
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
            'verification_token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'name' => ['required', 'string', 'max:100'],
            'age' => ['nullable', 'integer', 'between:15,100'],
            'facebook_url' => ['nullable', 'string', 'max:255', 'url'],
            'preparing_for' => ['nullable', 'array'],
            'preparing_for.*' => [
                'integer',
                Rule::exists('categories', 'id')->whereNull('parent_id'),
            ],
        ];
    }
}
