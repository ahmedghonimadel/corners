<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Models\CartFollowUp;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CartFollowUp
 */
class CartFollowUpResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $staffName = $this->relationLoaded('user') ? $this->user?->name : null;

        return [
            'id' => $this->id,
            'outcome' => $this->outcome?->value ?? (string) $this->outcome,
            'note' => $this->note,
            'staff_name' => $staffName,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
