<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Nested keys mirror the setting keys: {"contact": {"email": ...}, "policy": {...}}.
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
            'policy' => ['sometimes', 'array'],
            'policy.privacy' => ['nullable', 'string', 'max:65000'],
            'policy.terms' => ['nullable', 'string', 'max:65000'],
            'policy.refund' => ['nullable', 'string', 'max:65000'],
        ];
    }
}
