<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ProductStatus;
use App\Models\Collection;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        /** @var list<array<string, mixed>> $productsData */
        $productsData = File::json(database_path('data/products.json'));

        /** @var list<array<string, mixed>> $collectionsData */
        $collectionsData = File::json(database_path('data/collections.json'));

        DB::transaction(function () use ($productsData, $collectionsData): void {
            $productIdsByHandle = [];

            foreach ($productsData as $item) {
                $handle = (string) $item['handle'];

                $product = Product::query()->withTrashed()->updateOrCreate(
                    ['handle' => $handle],
                    [
                        'title' => $item['title'],
                        'description' => $item['description'] ?? null,
                        'vendor' => $item['vendor'] ?? null,
                        'product_type' => $item['product_type'] ?? null,
                        'price' => (int) $item['price'],
                        'compare_at_price' => isset($item['compare_at_price']) ? (int) $item['compare_at_price'] : null,
                        'stock' => (int) ($item['stock'] ?? (($item['available'] ?? true) ? 10 : 0)),
                        'sku' => $item['sku'] ?? null,
                        'status' => ProductStatus::tryFrom((string) ($item['status'] ?? 'active')) ?? ProductStatus::Active,
                        'tags' => $item['tags'] ?? [],
                        'seo' => $item['seo'] ?? null,
                    ]
                );

                if ($product->trashed()) {
                    $product->restore();
                }

                $productIdsByHandle[$handle] = $product->id;

                $this->syncProductImages($product, $item['images'] ?? []);
                $this->syncProductVariants($product, $item['variants'] ?? []);
            }

            foreach ($collectionsData as $index => $item) {
                $collection = Collection::query()->updateOrCreate(
                    ['handle' => (string) $item['handle']],
                    [
                        'title' => $item['title'],
                        'description' => $item['description'] ?? null,
                        'image' => $item['image'] ?? null,
                        'sort_order' => (int) ($item['sort_order'] ?? $index),
                        'is_published' => (bool) ($item['is_published'] ?? true),
                        'seo' => $item['seo'] ?? null,
                    ]
                );

                $syncPayload = [];
                foreach ($item['product_handles'] ?? [] as $pos => $productHandle) {
                    $productId = $productIdsByHandle[$productHandle] ?? null;
                    if ($productId !== null) {
                        $syncPayload[$productId] = ['position' => $pos];
                    }
                }

                $collection->products()->sync($syncPayload);
            }
        });
    }

    /**
     * @param  list<array<string, mixed>>  $images
     */
    private function syncProductImages(Product $product, array $images): void
    {
        $paths = [];
        foreach ($images as $pos => $img) {
            $path = (string) ($img['path'] ?? '');
            if ($path === '') {
                continue;
            }
            $paths[] = $path;

            $product->images()->updateOrCreate(
                ['path' => $path],
                [
                    'alt' => $img['alt'] ?? null,
                    'position' => $pos,
                ]
            );
        }

        if ($paths === []) {
            $product->images()->delete();
        } else {
            $product->images()->whereNotIn('path', $paths)->delete();
        }
    }

    /**
     * @param  list<array<string, mixed>>  $variants
     */
    private function syncProductVariants(Product $product, array $variants): void
    {
        if ($variants === []) {
            $product->variants()->delete();

            return;
        }

        foreach ($variants as $pos => $variant) {
            $product->variants()->updateOrCreate(
                ['position' => $pos],
                [
                    'title' => $variant['title'],
                    'sku' => $variant['sku'] ?? null,
                    'price' => (int) $variant['price'],
                    'compare_at_price' => isset($variant['compare_at_price']) ? (int) $variant['compare_at_price'] : null,
                    'stock' => (int) ($variant['stock'] ?? 0),
                    'options' => $variant['options'] ?? [],
                ]
            );
        }

        $product->variants()->where('position', '>=', count($variants))->delete();
    }
}
