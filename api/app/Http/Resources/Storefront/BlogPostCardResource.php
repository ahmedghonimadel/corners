<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\BlogPost;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin BlogPost
 */
class BlogPostCardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $title = $this->translate('title') ?? '';

        return [
            'id' => $this->id,
            'handle' => $this->handle,
            'title' => $title,
            'excerpt' => $this->translate('excerpt'),
            'image' => StorefrontFormatter::image($this->image, $title),
            'published_at' => $this->published_at?->toIso8601String(),
            'author' => $this->author,
        ];
    }
}
