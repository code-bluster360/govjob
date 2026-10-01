<?php

namespace App\Http\Requests\Admin;

use App\Services\HtmlSanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Nested keys mirror the setting keys: {"contact": {"email": ...}, "checkout": {...}}.
 */
class SettingsRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'contact' => ['sometimes', 'array'],
            'contact.email' => ['nullable', 'email', 'max:150'],
            'contact.phone' => ['nullable', 'string', 'max:20'],
            'contact.whatsapp' => ['nullable', 'string', 'max:20'],
            'contact.address' => ['nullable', 'string', 'max:300'],
            'social' => ['sometimes', 'array'],
            'social.facebook_page' => ['nullable', 'string', 'max:300', 'url:https'],
            'social.youtube' => ['nullable', 'string', 'max:300', 'url:https'],
            'checkout' => ['sometimes', 'array'],
            'checkout.default_form_header' => ['nullable', 'string', 'max:30000'],
            'policy' => ['sometimes', 'array'],
            'policy.privacy' => ['nullable', 'string', 'max:65000'],
            'policy.terms' => ['nullable', 'string', 'max:65000'],
            'policy.refund' => ['nullable', 'string', 'max:65000'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $max = config('govjob.form_header_max_chars');

                if (HtmlSanitizer::textLength($this->input('checkout.default_form_header')) > $max) {
                    $validator->errors()->add(
                        'checkout.default_form_header',
                        __('govjob.course.form_header_too_long', ['max' => $max]),
                    );
                }
            },
        ];
    }
}
