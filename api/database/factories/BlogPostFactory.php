<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\BlogPost;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<BlogPost>
 */
class BlogPostFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $titles = [
            ['en' => 'Styling Your Majlis for Ramadan', 'ar' => 'تنسيق المجلس لاستقبال شهر رمضان'],
            ['en' => 'How to Care for Natural Marble Trays', 'ar' => 'كيفية العناية بصواني الرخام الطبيعي'],
            ['en' => 'Art of Arabic Coffee Hospitality', 'ar' => 'فن ضيافة القهوة العربية الأصيلة'],
        ];
        $chosen = fake()->randomElement($titles);
        $suffix = fake()->unique()->numberBetween(1, 99999);

        return [
            'handle' => Str::slug($chosen['en']).'-'.$suffix,
            'title' => [
                'en' => $chosen['en'].' '.$suffix,
                'ar' => $chosen['ar'].' '.$suffix,
            ],
            'excerpt' => [
                'en' => fake()->sentence(15),
                'ar' => 'نصائح عملية وأفكار ملهمة لتجديد ديكور منزلك بأسلوب راقٍ.',
            ],
            'body' => [
                'en' => '<p>'.fake()->paragraphs(3, true).'</p>',
                'ar' => '<p>'.'اكتشف أحدث صيحات الديكور المنزلي والضيافة العربية مع خبراء شغف هوم.'.'</p>',
            ],
            'image' => '/cdn/shop/articles/blog-placeholder.jpg',
            'author' => 'Shaghaf Home Editorial',
            'published_at' => now()->subDays(fake()->numberBetween(1, 60)),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn () => ['published_at' => null]);
    }
}
