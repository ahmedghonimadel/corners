<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\Lead;
use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $lead = $this->route('lead');

        if (! $lead instanceof Lead || ! $user?->can('update', $lead)) {
            return false;
        }

        if ($this->exists('assigned_to_id')) {
            $rawAssignee = $this->input('assigned_to_id');
            if ($rawAssignee === null || $rawAssignee === '') {
                return $user->can('assignTo', [Lead::class, $lead, null]);
            }

            if (LeadRequestValidation::isPositiveDigitStringOrInt($rawAssignee)) {
                return $user->can('assignTo', [Lead::class, $lead, (int) $rawAssignee]);
            }
        }

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'source' => ['sometimes', 'required', Rule::enum(LeadSource::class)],
            'status' => ['sometimes', 'required', Rule::enum(LeadStatus::class)],
            'interest' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'estimated_value' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'next_follow_up_at' => ['sometimes', 'nullable', 'date', 'after_or_equal:'.now()->subDay()->toDateTimeString()],
            'assigned_to_id' => ['sometimes', 'nullable', 'integer', LeadRequestValidation::assigneeHasViewPermission()],
            'lost_reason' => ['sometimes', 'nullable', 'string', 'max:500'],
            'order_number' => ['sometimes', 'nullable', 'string', 'max:64'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $lead = $this->route('lead');
                if (! $lead instanceof Lead || $validator->errors()->isNotEmpty()) {
                    return;
                }

                $data = $validator->getData();

                $effectivePhone = array_key_exists('phone', $data) ? $data['phone'] : $lead->phone;
                $effectiveEmail = array_key_exists('email', $data) ? $data['email'] : $lead->email;
                if (blank($effectivePhone) && blank($effectiveEmail)) {
                    $validator->errors()->add('phone', 'A phone number or email address is required.');
                }

                $effectiveStatus = array_key_exists('status', $data)
                    ? (string) $data['status']
                    : $lead->status->value;

                $effectiveLostReason = array_key_exists('lost_reason', $data)
                    ? $data['lost_reason']
                    : $lead->lost_reason;

                if ($effectiveStatus === LeadStatus::Lost->value && blank($effectiveLostReason)) {
                    $validator->errors()->add('lost_reason', 'A lost reason is required when marking a lead as lost.');
                }

                if (array_key_exists('order_number', $data) && filled($data['order_number'])) {
                    if ($effectiveStatus !== LeadStatus::Won->value) {
                        $validator->errors()->add('order_number', 'An order number can only be linked when the lead status is won.');

                        return;
                    }

                    if (! Order::query()->where('number', (string) $data['order_number'])->exists()) {
                        $validator->errors()->add('order_number', 'The selected order number does not exist.');
                    }
                }
            },
        ];
    }

    protected function prepareForValidation(): void
    {
        LeadRequestValidation::normalizeStrings(
            $this,
            ['name', 'phone', 'email', 'interest', 'lost_reason', 'order_number'],
            ['phone', 'email', 'interest', 'estimated_value', 'next_follow_up_at', 'assigned_to_id', 'lost_reason', 'order_number'],
        );
    }
}
