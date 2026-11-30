<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Models\LeadActivity;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin LeadActivity
 */
class LeadActivityResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $staffName = $this->relationLoaded('user') ? $this->user?->name : null;

        return [
            'id' => $this->id,
            'type' => $this->type?->value ?? (string) $this->type,
            'body' => $this->body,
            'meta' => $this->meta,
            'staff_name' => $staffName,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
