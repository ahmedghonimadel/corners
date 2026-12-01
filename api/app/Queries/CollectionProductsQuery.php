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

            $productTypes = self::productTypes($filters['product_type'] ?? null);

            if ($productTypes !== []) {
                $query->whereIn('products.product_type', $productTypes);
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

    /**
     * Filter options for the collection sidebar, over the collection's active products.
     *
     * @return array{product_types: list<array{value: string, count: int}>, price_range: array{min: int, max: int}}
     */
    public static function facets(Collection $collection): array
    {
        $types = $collection->products()->active()->getQuery()
            ->toBase()
            ->reorder() // drop the relation's pivot ordering: MySQL only_full_group_by rejects it here
            ->whereNotNull('products.product_type')
            ->where('products.product_type', '!=', '')
            ->selectRaw('products.product_type as value, COUNT(*) as count')
            ->groupBy('products.product_type')
            ->orderBy('products.product_type')
            ->get()
            ->map(static fn (object $row): array => ['value' => (string) $row->value, 'count' => (int) $row->count])
            ->values()
            ->all();

        $prices = $collection->products()->active()->getQuery()
            ->toBase()
            ->reorder() // drop the relation's pivot ordering: MySQL only_full_group_by rejects it here
            ->selectRaw('MIN(products.price) as min, MAX(products.price) as max')
            ->first();

        return [
            'product_types' => $types,
            'price_range' => ['min' => (int) ($prices->min ?? 0), 'max' => (int) ($prices->max ?? 0)],
        ];
    }

    /**
     * Accepts "A,B" or ["A", "B"]; max 20 values of 100 chars.
     *
     * @return list<string>
     */
    private static function productTypes(mixed $raw): array
    {
        $values = is_array($raw) ? $raw : (is_string($raw) ? explode(',', $raw) : []);

        return array_values(array_slice(array_unique(array_filter(array_map(
            static fn (mixed $value): string => is_string($value) ? mb_substr(trim($value), 0, 100) : '',
            $values,
        ), static fn (string $value): bool => $value !== '')), 0, 20));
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
