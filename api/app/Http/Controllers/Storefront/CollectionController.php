<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\CollectionResource;
use App\Http\Resources\Storefront\CollectionWithProductsResource;
use App\Models\Collection;
use App\Queries\CollectionProductsQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CollectionController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $collections = Collection::query()
            ->published()
            ->ordered()
            ->withCount(['products as products_count' => static fn (Builder $q): Builder => $q->active()])
            ->get();

        return CollectionResource::collection($collections);
    }

    public function show(Request $request, string $handle): CollectionWithProductsResource
    {
        $collection = Collection::query()
            ->published()
            ->where('handle', $handle)
            ->withCount(['products as products_count' => static fn (Builder $q): Builder => $q->active()])
            ->firstOrFail();

        $products = CollectionProductsQuery::paginate($collection, $request);

        return new CollectionWithProductsResource($collection, $products);
    }
}
