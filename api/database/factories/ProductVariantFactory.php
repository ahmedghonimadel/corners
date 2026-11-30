<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ProductVariant>
 */
class ProductVariantFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $sizes = [
            ['en' => 'Small', 'ar' => 'صغير'],
            ['en' => 'Medium', 'ar' => 'متوسط'],
            ['en' => 'Large', 'ar' => 'كبير'],
        ];
        $chosen = fake()->randomElement($sizes);
        $price = fake()->numberBetween(45, 750) * 100;

        return [
            'product_id' => Product::factory(),
            'title' => $chosen,
            'sku' => 'SHV-'.strtoupper(Str::random(6)),
            'price' => $price,
            'compare_at_price' => null,
            'stock' => fake()->numberBetween(1, 30),
            'options' => ['Size' => $chosen['en']],
            'position' => fake()->numberBetween(0, 5),
        ];
    }
}
