<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin OrderItem
 */
class AdminOrderItemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'title' => $this->title,
            'variant_title' => $this->variant_title,
            'unit_price' => (int) $this->unit_price,
            'quantity' => (int) $this->quantity,
            'line_total' => (int) $this->line_total,
        ];
    }
}
