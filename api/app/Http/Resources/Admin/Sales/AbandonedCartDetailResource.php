<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Cart
 */
class AbandonedCartDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');
        $attributes = $this->resource->getAttributes();

        $activeItems = $this->relationLoaded('items')
            ? $this->items->filter(static fn (CartItem $item): bool => $item->product !== null)->values()
            : collect();

        $itemCount = (int) $activeItems->sum('quantity');
        $valueAmount = (int) $activeItems->sum(static function (CartItem $item): int {
            $unitPrice = $item->variant !== null
                ? (int) $item->variant->price
                : (int) ($item->product?->price ?? 0);

            return $unitPrice * (int) $item->quantity;
        });

        $followUpCount = array_key_exists('follow_ups_count', $attributes)
            ? (int) $attributes['follow_ups_count']
            : ($this->relationLoaded('followUps') ? $this->followUps->count() : 0);

        $latestFollowUp = $this->relationLoaded('latestFollowUp') && $this->latestFollowUp !== null
            ? new CartFollowUpResource($this->latestFollowUp)
            : null;

        $customer = $this->relationLoaded('user') && $this->user !== null
            ? [
                'name' => $this->user->name,
                'email' => $this->user->email,
                'phone' => $this->user->phone,
            ]
            : null;

        return [
            'id' => $this->id,
            'customer' => $customer,
            'item_count' => $itemCount,
            'value' => [
                'amount' => $valueAmount,
                'currency' => $currency,
            ],
            'last_activity_at' => $this->updated_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'follow_up_count' => $followUpCount,
            'latest_follow_up' => $latestFollowUp,
            'items' => AbandonedCartItemResource::collection($activeItems),
            'follow_ups' => CartFollowUpResource::collection($this->whenLoaded('followUps')),
        ];
    }
}
