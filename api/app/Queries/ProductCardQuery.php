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
        // '!' as the LIKE escape character is portable (a backslash is a syntax error in MySQL).
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $term);
        $pattern = '%'.mb_strtolower($escaped).'%';
        $en = self::jsonText($query, $column, "'$.en'");
        $ar = self::jsonText($query, $column, "'$.ar'");

        return $query->where(function (Builder $q) use ($en, $ar, $pattern): void {
            $q->whereRaw("LOWER(COALESCE({$en}, '')) LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("LOWER(COALESCE({$ar}, '')) LIKE ? ESCAPE '!'", [$pattern]);
        });
    }

    /**
     * SQL that extracts a JSON path as plain text (MySQL/MariaDB return quoted JSON from json_extract).
     */
    private static function jsonText(Builder $query, string $column, string $path): string
    {
        $driver = $query->getConnection()->getDriverName();

        return in_array($driver, ['mysql', 'mariadb'], true)
            ? "JSON_UNQUOTE(JSON_EXTRACT({$column}, {$path}))"
            : "json_extract({$column}, {$path})";
    }

    public static function applyTranslatedTitleOrder(Builder $query, string $direction = 'asc'): Builder
    {
        $locale = app()->getLocale() === 'ar' ? 'ar' : 'en';
        $dir = strtolower($direction) === 'desc' ? 'DESC' : 'ASC';

        return $query->orderByRaw(
            'LOWER(COALESCE(NULLIF('.self::jsonText($query, 'products.title', '?').", ''), ".self::jsonText($query, 'products.title', "'$.en'").", '')) {$dir}",
            ["$.{$locale}"]
        )->orderBy('products.id', $dir);
    }
}
