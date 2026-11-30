<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexAbandonedCartsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('carts.view') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', Rule::in(['all', 'new', 'followed_up'])],
            'min_value' => ['nullable', 'integer', 'min:0'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $updates = [];

        if ($this->has('search') && is_string($this->input('search'))) {
            $trimmed = trim($this->input('search'));
            $updates['search'] = $trimmed === '' ? null : $trimmed;
        }

        if ($this->has('status') && $this->input('status') === '') {
            $updates['status'] = null;
        }

        if ($this->has('min_value') && $this->input('min_value') === '') {
            $updates['min_value'] = null;
        }

        if ($updates !== []) {
            $this->merge($updates);
        }
    }
}
