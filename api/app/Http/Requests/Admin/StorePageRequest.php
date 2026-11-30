<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\PageType;
use App\Models\Page;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Page::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $type = $this->input('type', PageType::Page->value);

        return [
            'type' => ['required', Rule::enum(PageType::class)],
            'handle' => [
                'required',
                'string',
                'max:255',
                'alpha_dash:ascii',
                Rule::unique('pages', 'handle')->where(fn ($query) => $query->where('type', $type)),
            ],
            'title' => ['required', 'array'],
            'title.en' => ['required', 'string', 'max:255'],
            'title.ar' => ['nullable', 'string', 'max:255'],
            'body' => ['required', 'array'],
            'body.en' => ['required', 'string'],
            'body.ar' => ['nullable', 'string'],
            'is_published' => ['sometimes', 'boolean'],
            'seo' => ['nullable', 'array'],
            'seo.title' => ['nullable', 'array'],
            'seo.title.en' => ['nullable', 'string', 'max:255'],
            'seo.title.ar' => ['nullable', 'string', 'max:255'],
            'seo.description' => ['nullable', 'array'],
            'seo.description.en' => ['nullable', 'string', 'max:500'],
            'seo.description.ar' => ['nullable', 'string', 'max:500'],
        ];
    }
}
