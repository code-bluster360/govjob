<?php

namespace Database\Factories;

use App\Models\Teacher;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Teacher>
 */
class TeacherFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'slug' => fake()->unique()->slug(2),
            'designation' => 'মেন্টর',
            'qualifications' => ['BUET', '27th BCS'],
            'bio' => null,
            'photo_path' => null,
            'sort_order' => 0,
            'is_active' => true,
        ];
    }
}
