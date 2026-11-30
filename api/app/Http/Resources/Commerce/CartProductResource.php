<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class CartProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');
        $attributes = $this->resource->getAttributes();

        $hasVariants = array_key_exists('has_variants', $attributes)
            ? (bool) $this->getAttribute('has_variants')
            : ($this->relationLoaded('variants') && $this->variants->isNotEmpty());

        $hasInStockVariant = array_key_exists('has_in_stock_variant', $attributes)
            ? (bool) $this->getAttribute('has_in_stock_variant')
            : ($this->relationLoaded('variants') && $this->variants->contains(fn ($variant): bool => $variant->stock > 0));

        $available = $this->status === ProductStatus::Active
            && ($hasVariants ? $hasInStockVariant : $this->stock > 0);

        $images = $this->relationLoaded('images')
            ? $this->images->take(2)->map(static function (ProductImage $image): array {
                $path = $image->path;
                $url = str_starts_with($path, '/') || str_starts_with($path, 'http')
                    ? $path
                    : '/storage/'.ltrim($path, '/');

                return [
                    'url' => $url,
                    'alt' => $image->translate('alt'),
                ];
            })->values()->all()
            : [];

        $reviewCount = array_key_exists('published_reviews_count', $attributes)
            ? (int) $this->getAttribute('published_reviews_count')
            : 0;
        $reviewAvg = array_key_exists('published_reviews_avg_rating', $attributes)
            ? round((float) ($this->getAttribute('published_reviews_avg_rating') ?? 0), 2)
            : 0.0;

        return [
            'id' => $this->id,
            'handle' => $this->handle,
            'title' => $this->translate('title') ?? $this->handle,
            'vendor' => $this->vendor,
            'price' => [
                'amount' => (int) $this->price,
                'currency' => $currency,
            ],
            'compare_at_price' => $this->compare_at_price !== null
                ? [
                    'amount' => (int) $this->compare_at_price,
                    'currency' => $currency,
                ]
                : null,
            'available' => $available,
            'images' => $images,
            'rating' => [
                'average' => $reviewAvg,
                'count' => $reviewCount,
            ],
        ];
    }
}
