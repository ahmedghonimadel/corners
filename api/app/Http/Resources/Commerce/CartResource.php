<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Cart
 */
class CartResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');

        $items = $this->relationLoaded('items')
            ? $this->items->filter(fn (CartItem $item): bool => $item->product !== null)->values()
            : collect();

        $itemCount = (int) $items->sum('quantity');
        $subtotal = (int) $items->sum(function (CartItem $item): int {
            $unitPrice = $item->variant !== null
                ? (int) $item->variant->price
                : (int) ($item->product?->price ?? 0);

            return $unitPrice * $item->quantity;
        });

        return [
            'token' => $this->token,
            'items' => CartItemResource::collection($items),
            'item_count' => $itemCount,
            'subtotal' => [
                'amount' => $subtotal,
                'currency' => $currency,
            ],
        ];
    }
}
