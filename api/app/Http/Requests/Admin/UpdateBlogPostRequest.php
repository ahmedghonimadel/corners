<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\BlogPost;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBlogPostRequest extends FormRequest
{
    public function authorize(): bool
    {
        $blogPost = $this->route('blog_post') ?? $this->route('blogPost');

        return $blogPost instanceof BlogPost && ($this->user()?->can('update', $blogPost) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $blogPost = $this->route('blog_post') ?? $this->route('blogPost');

        return [
            'handle' => ['sometimes', 'required', 'string', 'max:255', 'alpha_dash:ascii', Rule::unique('blog_posts', 'handle')->ignore($blogPost)],
            'title' => ['sometimes', 'required', 'array'],
            'title.en' => ['required_with:title', 'string', 'max:255'],
            'title.ar' => ['nullable', 'string', 'max:255'],
            'excerpt' => ['nullable', 'array'],
            'excerpt.en' => ['nullable', 'string'],
            'excerpt.ar' => ['nullable', 'string'],
            'body' => ['sometimes', 'required', 'array'],
            'body.en' => ['required_with:body', 'string'],
            'body.ar' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:500'],
            'author' => ['nullable', 'string', 'max:255'],
            'published_at' => ['nullable', 'date'],
        ];
    }
}
