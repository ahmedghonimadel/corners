<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\BlogPost;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin BlogPost
 */
class BlogPostResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return array_merge(
            (new BlogPostCardResource($this->resource))->toArray($request),
            [
                'body_html' => $this->translate('body') ?? '',
            ],
        );
    }
}
