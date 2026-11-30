<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin;

use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProductImage
 */
class ProductImageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $path = $this->path;
        $url = str_starts_with($path, '/') || str_starts_with($path, 'http')
            ? $path
            : '/storage/'.ltrim($path, '/');

        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'path' => $path,
            'url' => $url,
            'alt' => $this->alt,
            'position' => $this->position,
        ];
    }
}
