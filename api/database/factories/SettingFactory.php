<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Setting;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Setting>
 */
class SettingFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'key' => 'setting_'.fake()->unique()->numberBetween(1, 99999),
            'value' => [
                'title' => ['en' => 'Shaghaf Home', 'ar' => 'شغف هوم'],
            ],
        ];
    }
}
