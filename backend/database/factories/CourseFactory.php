<?php

namespace Database\Factories;

use App\Enums\CourseStatus;
use App\Models\Category;
use App\Models\Course;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->unique()->sentence(4),
            'slug' => fake()->unique()->slug(4),
            'category_id' => Category::factory(),
            'sub_category_id' => null,
            'short_description' => fake()->sentence(),
            'description' => '<p>'.fake()->paragraph().'</p>',
            'price' => 4500,
            'offer_price' => null,
            'offer_expires_at' => null,
            'enrollment_starts_at' => now()->subDay(),
            'enrollment_ends_at' => null,
            'class_starts_at' => now()->addWeek(),
            'class_ends_at' => now()->addMonths(3),
            'facebook_group_url' => 'https://facebook.com/groups/'.fake()->unique()->numerify('##########'),
            'thumbnail_path' => null,
            'syllabus_path' => null,
            'status' => CourseStatus::Published,
            'is_featured' => false,
            'sort_order' => 0,
        ];
    }

    /**
     * Every course has its payment form (architecture §6.8).
     */
    public function configure(): static
    {
        return $this->afterCreating(function (Course $course) {
            $course->paymentForm()->firstOrCreate([], ['is_active' => true]);
        });
    }

    public function draft(): static
    {
        return $this->state(['status' => CourseStatus::Draft]);
    }

    public function free(): static
    {
        return $this->state(['price' => 0, 'offer_price' => null, 'offer_expires_at' => null]);
    }

    public function withOffer(int $offerPrice = 3600, mixed $expiresAt = null): static
    {
        return $this->state(['offer_price' => $offerPrice, 'offer_expires_at' => $expiresAt]);
    }
}
