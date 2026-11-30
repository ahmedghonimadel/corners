<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\Collection;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SyncCollectionProductsRequest extends FormRequest
{
    public function authorize(): bool
    {
        $collection = $this->route('collection');

        return $collection instanceof Collection && ($this->user()?->can('update', $collection) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'products' => ['sometimes', 'array'],
            'products.*.id' => ['required', 'integer', 'distinct', 'exists:products,id'],
            'products.*.position' => ['nullable', 'integer', 'min:0'],
            'product_ids' => ['sometimes', 'array'],
            'product_ids.*' => ['required', 'integer', 'distinct', 'exists:products,id'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (! $this->has('products') && ! $this->has('product_ids')) {
                    $validator->errors()->add('products', 'Either products or product_ids must be provided.');
                }
            },
        ];
    }
}
