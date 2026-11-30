<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin;

use App\Models\Collection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Collection
 */
class CollectionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'handle' => $this->handle,
            'title' => $this->title,
            'description' => $this->description,
            'image' => $this->image,
            'sort_order' => $this->sort_order,
            'is_published' => $this->is_published,
            'seo' => $this->seo,
            'products_count' => $this->whenCounted('products'),
            'products' => $this->whenLoaded('products', fn () => $this->products->map(fn ($product) => [
                'id' => $product->id,
                'handle' => $product->handle,
                'title' => $product->title,
                'price' => $product->price,
                'status' => $product->status?->value,
                'position' => $product->pivot?->position ?? 0,
                'pivot' => [
                    'position' => $product->pivot?->position ?? 0,
                ],
                'images' => $product->relationLoaded('images')
                    ? ProductImageResource::collection($product->images)
                    : [],
            ])),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
