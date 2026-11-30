<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Http\Resources\Admin\Sales\OrderContactAttemptResource;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
class AdminOrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status?->value ?? (string) $this->status,
            'payment_method' => $this->payment_method?->value ?? (string) $this->payment_method,
            'email' => $this->email,
            'phone' => $this->phone,
            'subtotal' => (int) $this->subtotal,
            'shipping' => (int) $this->shipping,
            'total' => (int) $this->total,
            'shipping_address' => $this->shipping_address ?? [],
            'notes' => $this->notes,
            'items' => AdminOrderItemResource::collection($this->whenLoaded('items')),
            // COD confirmation history, newest first (loaded on the order detail only).
            'contact_attempts' => OrderContactAttemptResource::collection($this->whenLoaded('contactAttempts')),
            'user' => $this->whenLoaded('user', fn (): ?array => $this->user !== null ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ] : null),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
