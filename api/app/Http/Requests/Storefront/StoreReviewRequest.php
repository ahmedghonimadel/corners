<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use App\Rules\Honeypot;
use Illuminate\Foundation\Http\FormRequest;

class StoreReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'author_name' => ['required', 'string', 'min:2', 'max:120'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:255'],
            'body' => ['required', 'string', 'min:5', 'max:2000'],
            'website' => ['nullable', new Honeypot],
        ];
    }

    protected function prepareForValidation(): void
    {
        $title = $this->input('title');

        $this->merge([
            'author_name' => is_string($this->input('author_name'))
                ? trim(strip_tags($this->input('author_name')))
                : $this->input('author_name'),
            'title' => is_string($title)
                ? (trim(strip_tags($title)) !== '' ? trim(strip_tags($title)) : null)
                : $title,
            'body' => is_string($this->input('body'))
                ? trim(strip_tags($this->input('body')))
                : $this->input('body'),
        ]);
    }
}
