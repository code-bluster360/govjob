<?php

namespace App\Http\Requests\Admin;

use App\Enums\CourseStatus;
use App\Enums\FeatureIcon;
use App\Models\Course;
use App\Services\HtmlSanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Create/update a course with its payment form. Sent as multipart form data;
 * booleans arrive as "1"/"0".
 */
class CourseRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Course|null $course */
        $course = $this->route('course');
        $uploads = config('govjob.uploads');

        return [
            'title' => ['required', 'string', 'max:200'],
            'slug' => ['nullable', 'string', 'max:220', 'alpha_dash:ascii', Rule::unique('courses', 'slug')->ignore($course)],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->whereNull('parent_id')],
            'sub_category_id' => [
                'nullable', 'integer',
                Rule::exists('categories', 'id')->where('parent_id', (int) $this->input('category_id')),
            ],
            'short_description' => ['nullable', 'string', 'max:300'],
            'description' => ['required', 'string', 'max:100000'],
            'price' => ['required', 'integer', 'min:0', 'max:1000000'],
            'offer_price' => ['nullable', 'integer', 'min:1', 'lt:price'],
            'offer_expires_at' => ['nullable', 'date'],
            'enrollment_starts_at' => ['required', 'date'],
            'enrollment_ends_at' => ['nullable', 'date', 'after_or_equal:enrollment_starts_at'],
            'class_starts_at' => ['required', 'date'],
            'class_ends_at' => ['required', 'date', 'after:class_starts_at'],
            'facebook_group_url' => [
                'required', 'string', 'max:500', 'url:https',
                'regex:#^https://((www|m|web)\.)?(facebook|fb)\.com/#i',
            ],
            'teacher_ids' => ['required', 'array', 'min:1', 'max:10'],
            'teacher_ids.*' => ['integer', 'distinct', Rule::exists('teachers', 'id')],
            'features' => ['nullable', 'array', 'max:20'],
            'features.*.text' => ['required', 'string', 'max:200'],
            'features.*.icon' => ['nullable', Rule::enum(FeatureIcon::class)],
            'banner' => [
                $course ? 'nullable' : 'required',
                'image', 'mimes:jpg,jpeg,png,webp', 'max:'.$uploads['banner_kb'],
                'dimensions:min_width=800,min_height=450',
            ],
            'syllabus' => ['nullable', 'file', 'mimes:pdf', 'max:'.$uploads['syllabus_kb']],
            'remove_syllabus' => ['sometimes', 'boolean'],
            'form_header_description' => ['nullable', 'string', 'max:30000'],
            'form_is_active' => ['sometimes', 'boolean'],
            'status' => ['required', Rule::enum(CourseStatus::class)],
            'is_featured' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65535'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $errors = $validator->errors();

                if ((int) $this->input('price') === 0 && $this->filled('offer_price') && ! $errors->has('price')) {
                    $errors->add('offer_price', __('govjob.course.offer_on_free'));
                }

                if ($this->filled('offer_expires_at') && ! $this->filled('offer_price')) {
                    $errors->add('offer_expires_at', __('govjob.course.offer_expiry_without_offer'));
                }

                if (! $errors->has('description') && app(HtmlSanitizer::class)->rich($this->input('description')) === null) {
                    $errors->add('description', __('govjob.course.description_empty'));
                }

                $max = config('govjob.form_header_max_chars');
                if (HtmlSanitizer::textLength($this->input('form_header_description')) > $max) {
                    $errors->add('form_header_description', __('govjob.course.form_header_too_long', ['max' => $max]));
                }
            },
        ];
    }
}
