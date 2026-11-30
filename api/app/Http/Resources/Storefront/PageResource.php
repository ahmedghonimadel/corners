<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\Page;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Page
 */
class PageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $seo = StorefrontFormatter::localizeRecursive($this->seo ?? []);

        return [
            'handle' => $this->handle,
            'title' => $this->translate('title') ?? '',
            'body_html' => $this->translate('body') ?? '',
            'seo' => [
                'title' => is_array($seo) && is_string($seo['title'] ?? null) ? $seo['title'] : null,
                'description' => is_array($seo) && is_string($seo['description'] ?? null) ? $seo['description'] : null,
            ],
        ];
    }
}
