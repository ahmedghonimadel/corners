<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\FollowUpOutcome;
use App\Models\Cart;
use App\Models\CartFollowUp;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CartFollowUp>
 */
class CartFollowUpFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'cart_id' => Cart::factory(),
            'user_id' => User::factory(),
            'outcome' => fake()->randomElement(FollowUpOutcome::cases()),
            'note' => fake()->optional()->sentence(),
        ];
    }
}
