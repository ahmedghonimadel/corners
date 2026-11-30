<?php

declare(strict_types=1);

namespace App\Http\Resources\Commerce;

use App\Models\FormSubmission;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin FormSubmission
 */
class AdminFormSubmissionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type?->value ?? (string) $this->type,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'payload' => $this->payload ?? [],
            'ip' => $this->ip,
            'user_agent' => $this->user_agent,
            'handled_at' => $this->handled_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
