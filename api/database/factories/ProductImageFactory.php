<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductImage>
 */
class ProductImageFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'path' => '/cdn/shop/products/110-marble-tray-360260.jpg',
            'alt' => [
                'en' => fake()->words(3, true),
                'ar' => 'صورة المنتج من شغف هوم',
            ],
            'position' => fake()->numberBetween(0, 10),
        ];
    }
}
