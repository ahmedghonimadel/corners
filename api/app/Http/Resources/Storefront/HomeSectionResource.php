<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\BlogPost;
use App\Models\Collection;
use App\Models\HomeSection;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection as SupportCollection;

/**
 * @mixin HomeSection
 */
class HomeSectionResource extends JsonResource
{
    /**
     * @param  array{
     *     products?: SupportCollection<int, Product>,
     *     collections?: SupportCollection<int, Collection>,
     *     posts?: SupportCollection<int, BlogPost>
     * }  $resolved
     */
    public function __construct(
        HomeSection $resource,
        private readonly array $resolved = [],
    ) {
        parent::__construct($resource);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $settings = StorefrontFormatter::localizeRecursive($this->settings ?? []);

        $payload = [
            'id' => $this->id,
            'type' => $this->type->value,
            'settings' => is_array($settings) && $settings !== [] ? $settings : (object) [],
        ];

        if (array_key_exists('products', $this->resolved)) {
            $payload['products'] = ProductCardResource::collection($this->resolved['products'])->resolve($request);
        }

        if (array_key_exists('collections', $this->resolved)) {
            $payload['collections'] = CollectionResource::collection($this->resolved['collections'])->resolve($request);
        }

        if (array_key_exists('posts', $this->resolved)) {
            $payload['posts'] = BlogPostCardResource::collection($this->resolved['posts'])->resolve($request);
        }

        return $payload;
    }
}
