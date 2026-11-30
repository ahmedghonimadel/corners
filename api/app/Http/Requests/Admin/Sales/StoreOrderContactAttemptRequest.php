<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Enums\ContactOutcome;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderContactAttemptRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('orders.confirm') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'channel' => ['required', 'string', Rule::in(['whatsapp', 'call'])],
            'outcome' => ['required', 'string', Rule::enum(ContactOutcome::class)],
            'note' => [
                Rule::requiredIf(fn (): bool => $this->input('outcome') === ContactOutcome::Cancelled->value),
                'nullable',
                'string',
                'max:1000',
            ],
            'callback_at' => [
                'nullable',
                'required_if:outcome,'.ContactOutcome::CallbackRequested->value,
                'date',
                'after:now',
            ],
        ];
    }
}
