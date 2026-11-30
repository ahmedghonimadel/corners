<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\Collection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Collection
 */
class CollectionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $title = $this->translate('title') ?? '';
        $attributes = $this->resource->getAttributes();
        $productsCount = array_key_exists('products_count', $attributes)
            ? (int) $attributes['products_count']
            : 0;

        return [
            'id' => $this->id,
            'handle' => $this->handle,
            'title' => $title,
            'description_html' => $this->translate('description'),
            'image' => StorefrontFormatter::image($this->image, $title),
            'products_count' => $productsCount,
        ];
    }
}
