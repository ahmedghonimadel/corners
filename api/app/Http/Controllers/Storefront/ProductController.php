<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\ProductResource;
use App\Models\Product;
use App\Queries\ProductCardQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class ProductController extends Controller
{
    public function show(string $handle): ProductResource
    {
        $product = Product::query()
            ->active()
            ->where('handle', $handle)
            ->with([
                'images',
                'variants',
                'collections' => static fn (BelongsToMany $q): BelongsToMany => $q->published()->ordered(),
            ])
            ->withCount(['publishedReviews as published_reviews_count'])
            ->withAvg(['publishedReviews as published_reviews_avg_rating'], 'rating')
            ->firstOrFail();

        $collectionIds = $product->collections->pluck('id');

        /** @var EloquentCollection<int, Product> $related */
        $related = $collectionIds->isEmpty()
            ? new EloquentCollection
            : ProductCardQuery::applyCardIncludes(Product::query()->active())
                ->whereKeyNot($product->id)
                ->whereHas('collections', static fn (Builder $q): Builder => $q->whereIn('collections.id', $collectionIds))
                ->limit(8)
                ->get();

        return new ProductResource($product, $related);
    }
}
