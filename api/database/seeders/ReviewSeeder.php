<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Review;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        /** @var list<array<string, mixed>> $reviewsData */
        $reviewsData = File::json(database_path('data/reviews.json'));

        /** @var array<string, int> $productIdsByHandle */
        $productIdsByHandle = Product::query()->pluck('id', 'handle')->all();

        DB::transaction(function () use ($reviewsData, $productIdsByHandle): void {
            foreach ($reviewsData as $item) {
                $handle = $item['product_handle'] ?? null;
                $productId = is_string($handle) ? ($productIdsByHandle[$handle] ?? null) : null;

                if ($productId === null) {
                    continue;
                }

                $review = Review::query()->updateOrCreate(
                    [
                        'product_id' => $productId,
                        'author_name' => (string) $item['author_name'],
                        'body' => (string) $item['body'],
                    ],
                    [
                        'user_id' => null,
                        'rating' => max(1, min(5, (int) ($item['rating'] ?? 5))),
                        'title' => $item['title'] ?? null,
                        'is_published' => (bool) ($item['is_published'] ?? true),
                    ]
                );

                if (! empty($item['created_at']) && $review->wasRecentlyCreated) {
                    $review->forceFill(['created_at' => $item['created_at']])->saveQuietly();
                }
            }
        });
    }
}
