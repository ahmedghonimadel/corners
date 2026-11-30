<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin OrderItem
 */
class OrderItemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');

        return [
            'title' => $this->title,
            'variant_title' => $this->variant_title,
            'quantity' => $this->quantity,
            'unit_price' => [
                'amount' => (int) $this->unit_price,
                'currency' => $currency,
            ],
            'line_total' => [
                'amount' => (int) $this->line_total,
                'currency' => $currency,
            ],
        ];
    }
}
