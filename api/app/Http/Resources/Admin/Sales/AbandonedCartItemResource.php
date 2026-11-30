<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Http\Resources\Storefront\StorefrontFormatter;
use App\Models\CartItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CartItem
 */
class AbandonedCartItemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');
        $product = $this->product;
        $variant = $this->variant;

        $unitPrice = $variant !== null
            ? (int) $variant->price
            : (int) ($product?->price ?? 0);
        $quantity = (int) $this->quantity;
        $lineTotal = $unitPrice * $quantity;

        $firstImage = $product !== null && $product->relationLoaded('images')
            ? $product->images->first()
            : null;

        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'product_handle' => $product?->handle,
            'title' => $product?->translate('title') ?? $product?->handle ?? '',
            'variant_title' => $variant?->translate('title'),
            'image_url' => StorefrontFormatter::imageUrl($firstImage?->path),
            'quantity' => $quantity,
            'unit_price' => [
                'amount' => $unitPrice,
                'currency' => $currency,
            ],
            'line_total' => [
                'amount' => $lineTotal,
                'currency' => $currency,
            ],
        ];
    }
}
