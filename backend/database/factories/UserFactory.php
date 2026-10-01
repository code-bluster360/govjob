<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'mobile' => '01'.fake()->randomElement(['3', '5', '6', '7', '8', '9']).fake()->unique()->numerify('########'),
            'password' => static::$password ??= Hash::make('password'),
            'role' => UserRole::Student,
            'status' => UserStatus::Active,
            'age' => fake()->numberBetween(18, 35),
            'mobile_verified_at' => now(),
            'remember_token' => Str::random(10),
        ];
    }

    public function admin(): static
    {
        return $this->state(['role' => UserRole::Admin]);
    }

    public function staff(): static
    {
        return $this->state(['role' => UserRole::Staff]);
    }

    public function blocked(): static
    {
        return $this->state(['status' => UserStatus::Blocked]);
    }
}
