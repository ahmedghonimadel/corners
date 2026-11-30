<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Collection;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Collection>
 */
class CollectionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $names = [
            ['en' => 'Dining & Serving', 'ar' => 'مستلزمات السفرة والتقديم'],
            ['en' => 'Coffee & Tea', 'ar' => 'القهوة والشاي'],
            ['en' => 'Home Decor', 'ar' => 'ديكور المنزل'],
            ['en' => 'Marble Trays', 'ar' => 'صواني الرخام'],
            ['en' => 'Candle Holders', 'ar' => 'حاملات الشموع'],
            ['en' => 'Ramadan Collection', 'ar' => 'تشكيلة رمضان'],
            ['en' => 'Vases & Planters', 'ar' => 'المزهريات والأصص'],
        ];
        $chosen = fake()->randomElement($names);
        $suffix = fake()->unique()->numberBetween(1, 99999);

        return [
            'handle' => Str::slug($chosen['en']).'-'.$suffix,
            'title' => [
                'en' => $chosen['en'].' '.$suffix,
                'ar' => $chosen['ar'].' '.$suffix,
            ],
            'description' => [
                'en' => '<p>'.fake()->sentence(12).'</p>',
                'ar' => '<p>'.'تشكيلة مختارة بعناية لمنزلك العصري.'.'</p>',
            ],
            'image' => '/cdn/shop/collections/collection-placeholder.jpg',
            'sort_order' => fake()->numberBetween(0, 50),
            'is_published' => true,
            'seo' => [
                'title' => ['en' => $chosen['en'], 'ar' => $chosen['ar']],
                'description' => ['en' => fake()->sentence(), 'ar' => 'تسوق أرقى مستلزمات المنزل من شغف هوم.'],
            ],
        ];
    }

    public function unpublished(): static
    {
        return $this->state(fn () => ['is_published' => false]);
    }
}
