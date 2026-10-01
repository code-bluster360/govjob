<?php

namespace Database\Factories;

use App\Enums\PaymentAccountType;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PaymentMethod>
 */
class PaymentMethodFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['bKash', 'Nagad', 'Rocket']),
            'account_number' => '017'.fake()->numerify('########'),
            'account_type' => PaymentAccountType::Personal,
            'instructions' => null,
            'logo_path' => null,
            'is_active' => true,
            'sort_order' => 0,
        ];
    }

    public function unconfigured(): static
    {
        return $this->state(['account_number' => null, 'is_active' => false]);
    }
}
