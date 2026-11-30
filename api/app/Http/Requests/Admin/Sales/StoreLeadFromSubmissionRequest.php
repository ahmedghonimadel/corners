<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;

class StoreLeadFromSubmissionRequest extends FormRequest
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
            'assigned_to_id' => ['nullable', 'integer', LeadRequestValidation::assigneeHasViewPermission()],
        ];
    }

    protected function prepareForValidation(): void
    {
        LeadRequestValidation::normalizeStrings(
            $this,
            [],
            ['assigned_to_id'],
        );
    }
}
