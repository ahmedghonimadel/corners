<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\Collection;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class ProductResource extends JsonResource
{
    /**
     * @param  EloquentCollection<int, Product>  $related
     */
    public function __construct(
        Product $resource,
        private readonly EloquentCollection $related = new EloquentCollection,
    ) {
        parent::__construct($resource);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $images = $this->relationLoaded('images')
            ? $this->images
                ->map(static fn (ProductImage $image): ?array => StorefrontFormatter::image($image->path, $image->translate('alt')))
                ->filter()
                ->values()
                ->all()
            : [];

        $collections = $this->relationLoaded('collections')
            ? $this->collections
                ->map(static fn (Collection $collection): array => [
                    'handle' => $collection->handle,
                    'title' => $collection->translate('title') ?? '',
                ])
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
            'description_html' => $this->translate('description'),
            'product_type' => $this->product_type,
            'tags' => $this->tags ?? [],
            'variants' => $this->relationLoaded('variants')
                ? ProductVariantResource::collection($this->variants)->resolve($request)
                : [],
            'collections' => $collections,
            'related' => ProductCardResource::collection($this->related)->resolve($request),
        ];
    }
}
