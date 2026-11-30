<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\ContactOutcome;
use App\Models\Order;
use App\Models\OrderContactAttempt;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OrderContactAttempt>
 */
class OrderContactAttemptFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'user_id' => User::factory(),
            'channel' => fake()->randomElement(['whatsapp', 'call']),
            'outcome' => ContactOutcome::NoAnswer,
            'note' => null,
            'callback_at' => null,
        ];
    }

    public function confirmed(): static
    {
        return $this->state(fn (): array => [
            'outcome' => ContactOutcome::Confirmed,
            'callback_at' => null,
        ]);
    }

    public function callbackRequested(?\DateTimeInterface $callbackAt = null): static
    {
        return $this->state(fn (): array => [
            'outcome' => ContactOutcome::CallbackRequested,
            'callback_at' => $callbackAt ?? now()->addHours(2),
        ]);
    }

    public function cancelled(?string $note = null): static
    {
        return $this->state(fn (): array => [
            'outcome' => ContactOutcome::Cancelled,
            'note' => $note ?? 'Customer requested cancellation',
            'callback_at' => null,
        ]);
    }
}
