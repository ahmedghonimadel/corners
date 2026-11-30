<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\ProductStatus;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $items = [
            ['en' => 'Marble Serving Tray', 'ar' => 'صينية تقديم رخامية'],
            ['en' => 'Arabic Coffee Cup Set', 'ar' => 'طقم فناجين قهوة عربية'],
            ['en' => 'Ceramic Decorative Vase', 'ar' => 'مزهرية سيراميك مزخرفة'],
            ['en' => 'Brass Incense Burner', 'ar' => 'مبخرة نحاسية فاخرة'],
            ['en' => 'Crystal Glass Pitcher', 'ar' => 'إبريق زجاجي كريستالي'],
            ['en' => 'Handwoven Table Runner', 'ar' => 'مفرش طاولة منسوج يدوياً'],
        ];
        $chosen = fake()->randomElement($items);
        $suffix = fake()->unique()->numberBetween(1, 99999);
        $price = fake()->numberBetween(45, 950) * 100;

        return [
            'handle' => Str::slug($chosen['en']).'-'.$suffix,
            'title' => [
                'en' => $chosen['en'].' '.$suffix,
                'ar' => $chosen['ar'].' '.$suffix,
            ],
            'description' => [
                'en' => '<p>'.fake()->paragraph().'</p>',
                'ar' => '<p>'.'منتج منزلي أنيق مصنوع من خامات عالية الجودة لإضفاء لمسة فاخرة على منزلك.'.'</p>',
            ],
            'vendor' => 'Shaghaf Home',
            'product_type' => fake()->randomElement(['Homeware', 'Tableware', 'Decor', 'Coffee & Tea']),
            'price' => $price,
            'compare_at_price' => fake()->boolean(40) ? $price + 5000 : null,
            'stock' => fake()->numberBetween(5, 50),
            'sku' => 'SH-'.strtoupper(Str::random(6)),
            'status' => ProductStatus::Active,
            'tags' => fake()->randomElements(['new', 'marble', 'ramadan', 'gift', 'best-seller'], 2),
            'seo' => [
                'title' => ['en' => $chosen['en'], 'ar' => $chosen['ar']],
                'description' => ['en' => fake()->sentence(), 'ar' => 'اطلب الآن من شغف هوم مع التوصيل السريع.'],
            ],
        ];
    }

    public function draft(): static
    {
        return $this->state(fn () => ['status' => ProductStatus::Draft]);
    }

    public function active(): static
    {
        return $this->state(fn () => ['status' => ProductStatus::Active]);
    }

    public function archived(): static
    {
        return $this->state(fn () => ['status' => ProductStatus::Archived]);
    }

    public function outOfStock(): static
    {
        return $this->state(fn () => ['stock' => 0]);
    }
}
