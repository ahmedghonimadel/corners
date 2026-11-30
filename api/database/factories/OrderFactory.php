<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $subtotal = fake()->numberBetween(100, 1500) * 100;
        $shipping = $subtotal >= 50000 ? 0 : 3000;

        return [
            'number' => 'SH-'.fake()->unique()->numberBetween(100001, 999999),
            'user_id' => null,
            'email' => fake()->safeEmail(),
            'phone' => '+97150'.fake()->numerify('#######'),
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentMethod::Cod,
            'subtotal' => $subtotal,
            'shipping' => $shipping,
            'total' => $subtotal + $shipping,
            'shipping_address' => [
                'name' => fake()->name(),
                'city' => fake()->randomElement(['Dubai', 'Abu Dhabi', 'Sharjah']),
                'area' => 'Al Barsha',
                'street' => fake()->streetAddress(),
            ],
            'notes' => null,
        ];
    }
}
