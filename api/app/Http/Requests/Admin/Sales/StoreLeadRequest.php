<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Enums\LeadSource;
use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user?->can('create', Lead::class)) {
            return false;
        }

        $rawAssignee = $this->input('assigned_to_id');
        if ($rawAssignee !== null && $rawAssignee !== '' && LeadRequestValidation::isPositiveDigitStringOrInt($rawAssignee)) {
            return $user->can('assignTo', [Lead::class, null, (int) $rawAssignee]);
        }

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required_without:email', 'nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'source' => ['required', Rule::enum(LeadSource::class)],
            'interest' => ['nullable', 'string', 'max:1000'],
            'estimated_value' => ['nullable', 'integer', 'min:0'],
            'next_follow_up_at' => ['nullable', 'date', 'after_or_equal:'.now()->subDay()->toDateTimeString()],
            'assigned_to_id' => ['nullable', 'integer', LeadRequestValidation::assigneeHasViewPermission()],
        ];
    }

    protected function prepareForValidation(): void
    {
        LeadRequestValidation::normalizeStrings(
            $this,
            ['name', 'phone', 'email', 'interest'],
            ['phone', 'email', 'interest', 'estimated_value', 'next_follow_up_at', 'assigned_to_id'],
        );
    }
}
