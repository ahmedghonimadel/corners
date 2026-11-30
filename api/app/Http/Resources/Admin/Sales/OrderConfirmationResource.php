<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
class OrderConfirmationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $shippingAddress = is_array($this->shipping_address) ? $this->shipping_address : [];
        $customerName = $shippingAddress['full_name']
            ?? $shippingAddress['name']
            ?? $this->user?->name
            ?? $this->email;

        $currency = (string) config('shop.currency', 'AED');
        $ageHours = $this->created_at !== null
            ? (int) max(0, floor($this->created_at->diffInHours(now())))
            : 0;

        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status?->value ?? (string) $this->status,
            'customer_name' => $customerName,
            'email' => $this->email,
            'phone' => $this->phone,
            'emirate' => $shippingAddress['emirate'] ?? null,
            'city' => $shippingAddress['city'] ?? null,
            'total' => [
                'amount' => (int) $this->total,
                'currency' => $currency,
            ],
            'item_count' => (int) ($this->item_count ?? 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'age_hours' => $ageHours,
            'attempts_count' => (int) ($this->contact_attempts_count ?? 0),
            'latest_attempt' => $this->latestContactAttempt !== null
                ? new OrderContactAttemptResource($this->latestContactAttempt)
                : null,
        ];
    }
}
