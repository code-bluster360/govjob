<?php

namespace Database\Factories;

use App\Enums\EnrollmentSource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Enrollment>
 */
class EnrollmentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'course_id' => Course::factory(),
            'source' => EnrollmentSource::Manual,
            'form_response_id' => null,
            'paid_amount' => 0,
            'note' => null,
            'enrolled_at' => now(),
        ];
    }
}
