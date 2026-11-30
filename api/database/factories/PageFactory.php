<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\PageType;
use App\Models\Page;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Page>
 */
class PageFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $pages = [
            ['en' => 'About Us', 'ar' => 'من نحن'],
            ['en' => 'Our Story', 'ar' => 'قصتنا'],
            ['en' => 'Care Guide', 'ar' => 'دليل العناية بالمنتجات'],
            ['en' => 'FAQ', 'ar' => 'الأسئلة الشائعة'],
        ];
        $chosen = fake()->randomElement($pages);
        $suffix = fake()->unique()->numberBetween(1, 99999);

        return [
            'handle' => Str::slug($chosen['en']).'-'.$suffix,
            'type' => PageType::Page,
            'title' => [
                'en' => $chosen['en'].' '.$suffix,
                'ar' => $chosen['ar'].' '.$suffix,
            ],
            'body' => [
                'en' => '<p>'.fake()->paragraphs(2, true).'</p>',
                'ar' => '<p>'.'مرحباً بكم في شغف هوم، وجهتكم الأولى لمستلزمات المنزل الفاخرة.'.'</p>',
            ],
            'is_published' => true,
            'seo' => [
                'title' => ['en' => $chosen['en'], 'ar' => $chosen['ar']],
                'description' => ['en' => fake()->sentence(), 'ar' => 'شغف هوم الإمارات.'],
            ],
        ];
    }

    public function policy(): static
    {
        return $this->state(fn () => ['type' => PageType::Policy]);
    }

    public function unpublished(): static
    {
        return $this->state(fn () => ['is_published' => false]);
    }
}
