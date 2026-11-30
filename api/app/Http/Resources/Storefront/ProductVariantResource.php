<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\ProductVariant;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProductVariant
 */
class ProductVariantResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $options = $this->options ?? [];

        return [
            'id' => $this->id,
            'title' => $this->translate('title') ?? '',
            'sku' => $this->sku,
            'price' => StorefrontFormatter::money($this->price),
            'compare_at_price' => StorefrontFormatter::money($this->compare_at_price),
            'available' => $this->stock > 0,
            'options' => $options === [] ? (object) [] : $options,
        ];
    }
}
