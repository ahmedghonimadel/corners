<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\Lead;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lead>
 */
class LeadFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'phone' => '+97150'.fake()->numerify('#######'),
            'email' => fake()->safeEmail(),
            'source' => fake()->randomElement(LeadSource::cases()),
            'status' => LeadStatus::New,
            'interest' => fake()->sentence(),
            'estimated_value' => fake()->numberBetween(500, 15000) * 100,
            'next_follow_up_at' => null,
            'lost_reason' => null,
            'assigned_to_id' => null,
            'created_by_id' => null,
            'form_submission_id' => null,
            'order_id' => null,
        ];
    }

    public function assignedTo(?User $user): static
    {
        return $this->state(fn (): array => ['assigned_to_id' => $user?->id]);
    }

    public function status(LeadStatus $status): static
    {
        return $this->state(fn (): array => ['status' => $status]);
    }

    public function overdue(): static
    {
        return $this->state(fn (): array => [
            'status' => LeadStatus::Contacted,
            'next_follow_up_at' => now()->subHours(2),
        ]);
    }

    public function won(?Order $order = null): static
    {
        return $this->state(fn (): array => [
            'status' => LeadStatus::Won,
            'order_id' => $order?->id,
        ]);
    }

    public function lost(string $reason = 'Out of budget'): static
    {
        return $this->state(fn (): array => [
            'status' => LeadStatus::Lost,
            'lost_reason' => $reason,
        ]);
    }
}
