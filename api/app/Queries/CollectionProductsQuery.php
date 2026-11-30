<?php

declare(strict_types=1);

namespace App\Queries;

use App\Models\Collection;
use App\Models\OrderItem;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

final class CollectionProductsQuery
{
    public const DEFAULT_PER_PAGE = 24;

    public const MAX_PER_PAGE = 48;

    public static function paginate(Collection $collection, Request $request): LengthAwarePaginator
    {
        // Paginate through the relation (keeps the pivot join and columns) but mutate its
        // underlying Eloquent builder, which is what the shared query helpers accept.
        $relation = $collection->products()->active();
        $query = $relation->getQuery();
        ProductCardQuery::applyCardIncludes($query);

        $filters = $request->query('filter');

        if (is_array($filters)) {
            $availability = $filters['availability'] ?? null;

            if (is_string($availability) && in_array($availability, ['in', 'out'], true)) {
                ProductCardQuery::applyAvailabilityFilter($query, $availability);
            }

            $priceMin = $filters['price_min'] ?? null;

            if ($priceMin !== null && $priceMin !== '' && is_numeric($priceMin)) {
                $query->where('products.price', '>=', max(0, (int) $priceMin));
            }

            $priceMax = $filters['price_max'] ?? null;

            if ($priceMax !== null && $priceMax !== '' && is_numeric($priceMax)) {
                $query->where('products.price', '<=', max(0, (int) $priceMax));
            }
        }

        $sort = $request->query('sort');
        self::applySort($query, is_string($sort) ? $sort : 'manual');

        $rawPerPage = $request->query('per_page');
        $perPage = is_numeric($rawPerPage) && (int) $rawPerPage > 0
            ? min((int) $rawPerPage, self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        return $relation->paginate($perPage)->withQueryString();
    }

    private static function applySort(Builder $query, string $sort): void
    {
        $query->reorder();

        match ($sort) {
            'best-selling' => $query->orderByDesc(
                OrderItem::query()
                    ->selectRaw('COALESCE(SUM(quantity), 0)')
                    ->whereColumn('order_items.product_id', 'products.id')
            )->orderBy('products.id'),
            'title-asc' => ProductCardQuery::applyTranslatedTitleOrder($query, 'asc'),
            'title-desc' => ProductCardQuery::applyTranslatedTitleOrder($query, 'desc'),
            'price-asc' => $query->orderBy('products.price')->orderBy('products.id'),
            'price-desc' => $query->orderByDesc('products.price')->orderBy('products.id'),
            'created-desc' => $query->orderByDesc('products.created_at')->orderByDesc('products.id'),
            'created-asc' => $query->orderBy('products.created_at')->orderBy('products.id'),
            default => $query->orderBy('collection_product.position')->orderBy('products.id'),
        };
    }
}
