<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class ProductCardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $images = $this->relationLoaded('images')
            ? $this->images
                ->take(2)
                ->map(static fn (ProductImage $image): ?array => StorefrontFormatter::image($image->path, $image->translate('alt')))
                ->filter()
                ->values()
                ->all()
            : [];

        return [
            'id' => $this->id,
            'handle' => $this->handle,
            'title' => $this->translate('title') ?? '',
            'vendor' => $this->vendor,
            'price' => StorefrontFormatter::money($this->price),
            'compare_at_price' => StorefrontFormatter::money($this->compare_at_price),
            'available' => StorefrontFormatter::productAvailable($this->resource),
            'images' => $images,
            'rating' => StorefrontFormatter::productRating($this->resource),
        ];
    }
}
