<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\CollectionResource;
use App\Http\Resources\Storefront\ProductCardResource;
use App\Models\Page;
use App\Queries\SearchQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SearchController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $term = is_string($request->query('q')) ? $request->query('q') : '';
        $rawPerPage = $request->query('per_page');
        $perPage = is_numeric($rawPerPage) && (int) $rawPerPage > 0
            ? (int) $rawPerPage
            : SearchQuery::DEFAULT_PER_PAGE;

        $products = SearchQuery::products($term, $perPage);

        return ProductCardResource::collection($products);
    }

    public function suggest(Request $request): JsonResponse
    {
        $term = is_string($request->query('q')) ? $request->query('q') : '';
        $results = SearchQuery::suggest($term);

        return response()->json([
            'data' => [
                'products' => ProductCardResource::collection($results['products'])->resolve($request),
                'collections' => CollectionResource::collection($results['collections'])->resolve($request),
                'pages' => $results['pages']
                    ->map(static fn (Page $page): array => [
                        'handle' => $page->handle,
                        'title' => $page->translate('title') ?? '',
                    ])
                    ->values()
                    ->all(),
            ],
        ]);
    }
}
