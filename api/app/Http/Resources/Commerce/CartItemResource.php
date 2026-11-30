<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\CartItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CartItem
 */
class CartItemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');
        $unitPrice = $this->variant !== null
            ? (int) $this->variant->price
            : (int) ($this->product?->price ?? 0);
        $lineTotal = $unitPrice * $this->quantity;

        return [
            'id' => $this->id,
            'product' => new CartProductResource($this->product),
            'variant' => $this->variant !== null ? new CartVariantResource($this->variant) : null,
            'quantity' => $this->quantity,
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
