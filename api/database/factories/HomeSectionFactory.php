<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\HomeSectionType;
use App\Models\HomeSection;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<HomeSection>
 */
class HomeSectionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => HomeSectionType::RichText,
            'position' => fake()->numberBetween(0, 20),
            'is_visible' => true,
            'settings' => [
                'heading' => ['en' => 'Welcome to Shaghaf Home', 'ar' => 'مرحباً بكم في شغف هوم'],
                'text' => ['en' => '<p>Curated tableware and home decor.</p>', 'ar' => '<p>أرقى مستلزمات الضيافة والديكور المنزلي.</p>'],
                'button_text' => ['en' => 'Shop Now', 'ar' => 'تسوق الآن'],
                'button_url' => '/collections',
            ],
        ];
    }

    public function hidden(): static
    {
        return $this->state(fn () => ['is_visible' => false]);
    }
}
