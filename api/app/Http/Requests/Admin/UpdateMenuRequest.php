<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMenuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('menus.update') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'items' => ['required', 'array'],
            'items.*.title' => ['required', 'array'],
            'items.*.title.en' => ['required', 'string', 'max:255'],
            'items.*.title.ar' => ['nullable', 'string', 'max:255'],
            'items.*.url' => ['required', 'string', 'max:500'],
            'items.*.children' => ['nullable', 'array'],
            'items.*.children.*.title' => ['required_with:items.*.children', 'array'],
            'items.*.children.*.title.en' => ['required_with:items.*.children', 'string', 'max:255'],
            'items.*.children.*.title.ar' => ['nullable', 'string', 'max:255'],
            'items.*.children.*.url' => ['required_with:items.*.children', 'string', 'max:500'],
            'items.*.children.*.children' => ['nullable', 'array'],
        ];
    }
}
