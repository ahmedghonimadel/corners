<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\HomeSection;
use Illuminate\Foundation\Http\FormRequest;

class UpdateHomeSectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $section = $this->route('home_section') ?? $this->route('homeSection');

        return $section instanceof HomeSection && ($this->user()?->can('update', $section) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'is_visible' => ['sometimes', 'boolean'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'settings' => ['sometimes', 'array'],
        ];
    }
}
