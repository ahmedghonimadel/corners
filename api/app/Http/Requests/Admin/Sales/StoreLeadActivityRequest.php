<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Enums\LeadActivityType;
use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLeadActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        $lead = $this->route('lead');

        return $lead instanceof Lead
            && ($this->user()?->can('update', $lead) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', 'string', Rule::in(array_map(
                static fn (LeadActivityType $type): string => $type->value,
                LeadActivityType::clientCreatable(),
            ))],
            'body' => ['required', 'string', 'max:2000'],
            'next_follow_up_at' => ['nullable', 'date'],
        ];
    }

    protected function prepareForValidation(): void
    {
        LeadRequestValidation::normalizeStrings(
            $this,
            ['body'],
            ['next_follow_up_at'],
        );
    }
}
