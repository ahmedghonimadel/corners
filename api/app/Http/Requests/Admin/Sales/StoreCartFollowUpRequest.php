<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Enums\FollowUpOutcome;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCartFollowUpRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('carts.follow_up') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'outcome' => ['required', Rule::enum(FollowUpOutcome::class)],
            'note' => ['nullable', 'string', 'max:1000'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('note') && is_string($this->input('note'))) {
            $trimmed = trim($this->input('note'));
            $this->merge([
                'note' => $trimmed === '' ? null : $trimmed,
            ]);
        }
    }
}
