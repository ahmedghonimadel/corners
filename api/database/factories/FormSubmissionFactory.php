<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\FormType;
use App\Models\FormSubmission;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FormSubmission>
 */
class FormSubmissionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => FormType::Contact,
            'name' => fake()->name(),
            'email' => fake()->safeEmail(),
            'phone' => '+97150'.fake()->numerify('#######'),
            'payload' => [
                'subject' => 'Product Inquiry',
                'message' => fake()->paragraph(),
            ],
            'ip' => fake()->ipv4(),
            'user_agent' => 'Mozilla/5.0',
            'handled_at' => null,
        ];
    }

    public function handled(): static
    {
        return $this->state(fn () => ['handled_at' => now()]);
    }
}
