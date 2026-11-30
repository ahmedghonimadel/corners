<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Menu;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Menu>
 */
class MenuFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'handle' => 'menu-'.fake()->unique()->numberBetween(1, 99999),
            'items' => [
                [
                    'title' => ['en' => 'Home', 'ar' => 'الرئيسية'],
                    'url' => '/',
                    'children' => [],
                ],
                [
                    'title' => ['en' => 'Shop All', 'ar' => 'تسوق الكل'],
                    'url' => '/collections',
                    'children' => [
                        [
                            'title' => ['en' => 'Marble Trays', 'ar' => 'صواني الرخام'],
                            'url' => '/collections/marble-trays',
                            'children' => [],
                        ],
                    ],
                ],
            ],
        ];
    }
}
