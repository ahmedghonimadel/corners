<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Models\OrderContactAttempt;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin OrderContactAttempt
 */
class OrderContactAttemptResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'channel' => $this->channel,
            'outcome' => $this->outcome?->value ?? (string) $this->outcome,
            'note' => $this->note,
            'callback_at' => $this->callback_at?->toIso8601String(),
            'staff_name' => $this->user?->name,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
