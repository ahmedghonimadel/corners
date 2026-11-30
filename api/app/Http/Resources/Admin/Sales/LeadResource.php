<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin\Sales;

use App\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/**
 * @mixin Lead
 */
class LeadResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $currency = (string) config('shop.currency', 'AED');
        $attributes = $this->resource->getAttributes();

        $activitiesCount = array_key_exists('activities_count', $attributes)
            ? (int) $attributes['activities_count']
            : ($this->relationLoaded('activities') ? $this->activities->count() : 0);

        $rawLastActivityAt = array_key_exists('last_activity_at', $attributes)
            ? $attributes['last_activity_at']
            : ($this->relationLoaded('activities') ? $this->activities->max('created_at') : null);

        $lastActivityAt = $rawLastActivityAt !== null
            ? Carbon::parse($rawLastActivityAt)->toIso8601String()
            : null;

        $assignee = $this->relationLoaded('assignee') && $this->assignee !== null
            ? [
                'id' => $this->assignee->id,
                'name' => $this->assignee->name,
            ]
            : null;

        $order = $this->relationLoaded('order') && $this->order !== null
            ? [
                'id' => $this->order->id,
                'number' => $this->order->number,
            ]
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'source' => $this->source?->value ?? (string) $this->source,
            'status' => $this->status?->value ?? (string) $this->status,
            'interest' => $this->interest,
            'estimated_value' => $this->estimated_value !== null
                ? [
                    'amount' => (int) $this->estimated_value,
                    'currency' => $currency,
                ]
                : null,
            'next_follow_up_at' => $this->next_follow_up_at?->toIso8601String(),
            'is_overdue' => $this->isOverdue(),
            'lost_reason' => $this->lost_reason,
            'assignee' => $assignee,
            'form_submission_id' => $this->form_submission_id,
            'order' => $order,
            'activities_count' => $activitiesCount,
            'last_activity_at' => $lastActivityAt,
            'activities' => LeadActivityResource::collection($this->whenLoaded('activities')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
