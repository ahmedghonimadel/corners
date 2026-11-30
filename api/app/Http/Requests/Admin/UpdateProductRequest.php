<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\ProductStatus;
use App\Models\Product;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        $product = $this->route('product');

        return $product instanceof Product && ($this->user()?->can('update', $product) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Product|null $product */
        $product = $this->route('product');

        return [
            'handle' => ['sometimes', 'required', 'string', 'max:255', 'alpha_dash:ascii', Rule::unique('products', 'handle')->ignore($product)],
            'title' => ['sometimes', 'required', 'array'],
            'title.en' => ['required_with:title', 'string', 'max:255'],
            'title.ar' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'array'],
            'description.en' => ['nullable', 'string'],
            'description.ar' => ['nullable', 'string'],
            'vendor' => ['nullable', 'string', 'max:255'],
            'product_type' => ['nullable', 'string', 'max:255'],
            'price' => ['sometimes', 'required', 'integer', 'min:0'],
            'compare_at_price' => ['nullable', 'integer', 'min:0'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'sku' => ['nullable', 'string', 'max:100'],
            'status' => ['sometimes', Rule::enum(ProductStatus::class)],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:100'],
            'seo' => ['nullable', 'array'],
            'seo.title' => ['nullable', 'array'],
            'seo.title.en' => ['nullable', 'string', 'max:255'],
            'seo.title.ar' => ['nullable', 'string', 'max:255'],
            'seo.description' => ['nullable', 'array'],
            'seo.description.en' => ['nullable', 'string', 'max:500'],
            'seo.description.ar' => ['nullable', 'string', 'max:500'],
            'collection_ids' => ['nullable', 'array'],
            'collection_ids.*' => ['integer', 'distinct', 'exists:collections,id'],
            'variants' => ['nullable', 'array'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.title' => ['required_with:variants', 'array'],
            'variants.*.title.en' => ['required_with:variants', 'string', 'max:255'],
            'variants.*.title.ar' => ['nullable', 'string', 'max:255'],
            'variants.*.sku' => ['nullable', 'string', 'max:100'],
            'variants.*.price' => ['required_with:variants', 'integer', 'min:0'],
            'variants.*.compare_at_price' => ['nullable', 'integer', 'min:0'],
            'variants.*.stock' => ['nullable', 'integer', 'min:0'],
            'variants.*.options' => ['nullable', 'array'],
            'variants.*.position' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
