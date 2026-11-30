<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');

        return [
            'number' => $this->number,
            'status' => $this->status?->value ?? (string) $this->status,
            'payment_method' => $this->payment_method?->value ?? (string) $this->payment_method,
            'email' => $this->email,
            'phone' => $this->phone,
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'subtotal' => [
                'amount' => (int) $this->subtotal,
                'currency' => $currency,
            ],
            'shipping' => [
                'amount' => (int) $this->shipping,
                'currency' => $currency,
            ],
            'total' => [
                'amount' => (int) $this->total,
                'currency' => $currency,
            ],
            'shipping_address' => $this->shipping_address ?? [],
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
