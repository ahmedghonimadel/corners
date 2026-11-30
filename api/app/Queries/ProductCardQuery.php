<?php

declare(strict_types=1);

namespace App\Queries;

use Illuminate\Database\Eloquent\Builder;

final class ProductCardQuery
{
    public static function applyCardIncludes(Builder $query): Builder
    {
        return $query
            ->with(['images'])
            ->withCount(['publishedReviews as published_reviews_count'])
            ->withAvg(['publishedReviews as published_reviews_avg_rating'], 'rating')
            ->withExists([
                'variants as has_variants',
                'variants as has_in_stock_variant' => fn (Builder $variantQuery): Builder => $variantQuery->where('stock', '>', 0),
            ]);
    }

    public static function applyAvailabilityFilter(Builder $query, string $availability): Builder
    {
        if ($availability === 'in') {
            return $query->where(function (Builder $q): void {
                $q->whereHas('variants', fn (Builder $variantQuery): Builder => $variantQuery->where('stock', '>', 0))
                    ->orWhere(function (Builder $productQuery): void {
                        $productQuery->whereDoesntHave('variants')
                            ->where('products.stock', '>', 0);
                    });
            });
        }

        if ($availability === 'out') {
            return $query->where(function (Builder $q): void {
                $q->where(function (Builder $variantQuery): void {
                    $variantQuery->whereHas('variants')
                        ->whereDoesntHave('variants', fn (Builder $subQuery): Builder => $subQuery->where('stock', '>', 0));
                })->orWhere(function (Builder $productQuery): void {
                    $productQuery->whereDoesntHave('variants')
                        ->where('products.stock', '<=', 0);
                });
            });
        }

        return $query;
    }

    public static function applyTitleSearch(Builder $query, string $term, string $column = 'products.title'): Builder
    {
        $escaped = addcslashes($term, '\\%_');
        $pattern = '%'.mb_strtolower($escaped).'%';

        return $query->where(function (Builder $q) use ($column, $pattern): void {
            $q->whereRaw("LOWER(COALESCE(json_extract({$column}, '$.en'), '')) LIKE ? ESCAPE '\\'", [$pattern])
                ->orWhereRaw("LOWER(COALESCE(json_extract({$column}, '$.ar'), '')) LIKE ? ESCAPE '\\'", [$pattern]);
        });
    }

    public static function applyTranslatedTitleOrder(Builder $query, string $direction = 'asc'): Builder
    {
        $locale = app()->getLocale() === 'ar' ? 'ar' : 'en';
        $dir = strtolower($direction) === 'desc' ? 'DESC' : 'ASC';

        return $query->orderByRaw(
            "LOWER(COALESCE(NULLIF(json_extract(products.title, ?), ''), json_extract(products.title, '$.en'), '')) {$dir}",
            ["$.{$locale}"]
        )->orderBy('products.id', $dir);
    }
}
