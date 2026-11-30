<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MenuItemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var array<string, mixed> $item */
        $item = is_array($this->resource) ? $this->resource : [];

        $title = StorefrontFormatter::localizeRecursive($item['title'] ?? '');
        $children = is_array($item['children'] ?? null) ? $item['children'] : [];

        $payload = [
            'title' => is_string($title) ? $title : '',
            'url' => (string) ($item['url'] ?? '/'),
            'children' => self::collection($children)->resolve($request),
        ];

        $rawImage = $item['image'] ?? null;

        if (is_string($rawImage) && trim($rawImage) !== '') {
            $payload['image'] = StorefrontFormatter::image($rawImage, $payload['title']);
        } elseif (is_array($rawImage) && ! empty($rawImage['url'])) {
            $alt = StorefrontFormatter::localizeRecursive($rawImage['alt'] ?? null);
            $payload['image'] = StorefrontFormatter::image(
                (string) $rawImage['url'],
                is_string($alt) ? $alt : null,
            );
        }

        return $payload;
    }
}
