<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeacherRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:120', 'alpha_dash:ascii', Rule::unique('teachers', 'slug')->ignore($this->route('teacher'))],
            'designation' => ['nullable', 'string', 'max:150'],
            'qualifications' => ['nullable', 'array', 'max:10'],
            'qualifications.*' => ['required', 'string', 'max:100'],
            'bio' => ['nullable', 'string', 'max:20000'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('govjob.uploads.photo_kb')],
            'remove_photo' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65535'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
