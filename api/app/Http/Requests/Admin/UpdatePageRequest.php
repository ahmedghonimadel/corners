<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\PageType;
use App\Models\Page;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePageRequest extends FormRequest
{
    public function authorize(): bool
    {
        $page = $this->route('page');

        return $page instanceof Page && ($this->user()?->can('update', $page) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Page|null $page */
        $page = $this->route('page');
        $type = $this->input('type', $page?->type?->value ?? PageType::Page->value);

        return [
            'type' => ['sometimes', 'required', Rule::enum(PageType::class)],
            'handle' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                'alpha_dash:ascii',
                Rule::unique('pages', 'handle')
                    ->where(fn ($query) => $query->where('type', $type))
                    ->ignore($page),
            ],
            'title' => ['sometimes', 'required', 'array'],
            'title.en' => ['required_with:title', 'string', 'max:255'],
            'title.ar' => ['nullable', 'string', 'max:255'],
            'body' => ['sometimes', 'required', 'array'],
            'body.en' => ['required_with:body', 'string'],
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
