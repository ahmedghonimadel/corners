<?php

declare(strict_types=1);

namespace App\Queries;

use App\Enums\PageType;
use App\Models\Collection;
use App\Models\Page;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;

final class SearchQuery
{
    public const DEFAULT_PER_PAGE = 24;

    public const MAX_PER_PAGE = 48;

    public static function products(string $term, int $perPage = self::DEFAULT_PER_PAGE): LengthAwarePaginator
    {
        $trimmed = trim($term);
        $clampedPerPage = min(max($perPage, 1), self::MAX_PER_PAGE);

        if ($trimmed === '') {
            return new LengthAwarePaginator(
                items: [],
                total: 0,
                perPage: $clampedPerPage,
                currentPage: Paginator::resolveCurrentPage(),
                options: ['path' => Paginator::resolveCurrentPath()],
            );
        }

        $query = ProductCardQuery::applyCardIncludes(Product::query()->active());
        ProductCardQuery::applyTitleSearch($query, $trimmed, 'products.title');

        return $query->orderByDesc('products.id')
            ->paginate($clampedPerPage)
            ->withQueryString();
    }

    /**
     * @return array{
     *     products: EloquentCollection<int, Product>,
     *     collections: EloquentCollection<int, Collection>,
     *     pages: EloquentCollection<int, Page>
     * }
     */
    public static function suggest(string $term): array
    {
        $trimmed = trim($term);

        if ($trimmed === '') {
            return [
                'products' => new EloquentCollection,
                'collections' => new EloquentCollection,
                'pages' => new EloquentCollection,
            ];
        }

        $productsQuery = ProductCardQuery::applyCardIncludes(Product::query()->active());
        ProductCardQuery::applyTitleSearch($productsQuery, $trimmed, 'products.title');
        $products = $productsQuery->orderByDesc('products.id')->limit(6)->get();

        $collectionsQuery = Collection::query()
            ->published()
            ->withCount(['products as products_count' => fn (Builder $q): Builder => $q->active()]);
        ProductCardQuery::applyTitleSearch($collectionsQuery, $trimmed, 'collections.title');
        $collections = $collectionsQuery->ordered()->limit(3)->get();

        $pagesQuery = Page::query()->published()->ofType(PageType::Page);
        ProductCardQuery::applyTitleSearch($pagesQuery, $trimmed, 'pages.title');
        $pages = $pagesQuery->orderBy('id')->limit(3)->get();

        return [
            'products' => $products,
            'collections' => $collections,
            'pages' => $pages,
        ];
    }
}
