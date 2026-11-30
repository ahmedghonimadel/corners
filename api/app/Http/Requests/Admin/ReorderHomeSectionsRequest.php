<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\HomeSection;
use Illuminate\Foundation\Http\FormRequest;

class ReorderHomeSectionsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('reorder', HomeSection::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:home_sections,id'],
        ];
    }
}
