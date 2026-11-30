<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\Collection;
use App\Queries\CollectionProductsQuery;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Collection
 */
class CollectionWithProductsResource extends JsonResource
{
    public function __construct(
        Collection $resource,
        private readonly LengthAwarePaginator $products,
    ) {
        parent::__construct($resource);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $base = (new CollectionResource($this->resource))->toArray($request);

        /** @var array<string, mixed> $paginated */
        $paginated = ProductCardResource::collection($this->products)
            ->response($request)
            ->getData(true);

        return array_merge($base, [
            'products' => $paginated,
            'facets' => CollectionProductsQuery::facets($this->resource),
        ]);
    }
}
