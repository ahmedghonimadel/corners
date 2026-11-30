<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\ProductVariant;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProductVariant
 */
class CartVariantResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');

        return [
            'id' => $this->id,
            'title' => $this->translate('title') ?? '',
            'sku' => $this->sku,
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
            'available' => $this->stock > 0,
            'options' => $this->options ?? [],
        ];
    }
}
