<?php

namespace Database\Factories;

use App\Enums\ResponseStatus;
use App\Models\Course;
use App\Models\FormResponse;
use App\Models\PaymentForm;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<FormResponse>
 */
class FormResponseFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'course_id' => Course::factory(),
            'payment_form_id' => fn (array $attributes) => PaymentForm::query()
                ->where('course_id', $attributes['course_id'])->value('id'),
            'user_id' => User::factory(),
            'name' => fake()->name(),
            'payment_method_id' => PaymentMethod::factory(),
            'sender_number' => '018'.fake()->numerify('########'),
            'transaction_id' => Str::upper(Str::random(10)),
            'amount' => 4500,
            'expected_amount' => 4500,
            'screenshot_path' => 'payments/test/'.Str::uuid().'.png',
            'status' => ResponseStatus::Pending,
        ];
    }

    public function pending(): static
    {
        return $this->state(['status' => ResponseStatus::Pending, 'reviewed_at' => null]);
    }

    public function approved(): static
    {
        return $this->state(['status' => ResponseStatus::Approved, 'reviewed_at' => now()]);
    }

    public function rejected(): static
    {
        return $this->state(['status' => ResponseStatus::Rejected, 'reviewed_at' => now(), 'rejection_reason' => 'ভুল ট্রানজেকশন আইডি']);
    }
}
