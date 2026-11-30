<?php

declare(strict_types=1);

namespace App\Http\Resources\Storefront;

use App\Models\Product;

final class StorefrontFormatter
{
    /**
     * Format minor-unit integer amount as a Money object.
     *
     * @return array{amount: int, currency: string}|null
     */
    public static function money(?int $amount): ?array
    {
        if ($amount === null) {
            return null;
        }

        return [
            'amount' => $amount,
            'currency' => 'AED',
        ];
    }

    /**
     * Normalize a stored image path into a public URL.
     */
    public static function imageUrl(?string $path): ?string
    {
        if ($path === null) {
            return null;
        }

        $trimmed = trim($path);

        if ($trimmed === '') {
            return null;
        }

        if (
            str_starts_with($trimmed, '/')
            || str_starts_with($trimmed, 'http://')
            || str_starts_with($trimmed, 'https://')
        ) {
            return $trimmed;
        }

        return '/storage/'.ltrim($trimmed, '/');
    }

    /**
     * Format a path and optional alt text into an Image object.
     *
     * @return array{url: string, alt: string|null}|null
     */
    public static function image(?string $path, ?string $alt = null): ?array
    {
        $url = self::imageUrl($path);

        if ($url === null) {
            return null;
        }

        return [
            'url' => $url,
            'alt' => $alt,
        ];
    }

    /**
     * Determine whether a product is available for purchase without triggering lazy loading.
     */
    public static function productAvailable(Product $product): bool
    {
        $attributes = $product->getAttributes();

        if (array_key_exists('has_variants', $attributes)) {
            return (bool) $attributes['has_variants']
                ? (bool) ($attributes['has_in_stock_variant'] ?? false)
                : $product->stock > 0;
        }

        if ($product->relationLoaded('variants')) {
            return $product->variants->isNotEmpty()
                ? $product->variants->contains(static fn ($variant): bool => $variant->stock > 0)
                : $product->stock > 0;
        }

        return $product->stock > 0;
    }

    /**
     * Build a product's rating summary from preloaded aggregates without triggering strict attribute errors.
     *
     * @return array{average: float, count: int}
     */
    public static function productRating(Product $product): array
    {
        $attributes = $product->getAttributes();
        $count = (int) ($attributes['published_reviews_count'] ?? 0);
        $average = $count > 0
            ? round((float) ($attributes['published_reviews_avg_rating'] ?? 0.0), 2)
            : 0.0;

        return [
            'average' => $average,
            'count' => $count,
        ];
    }

    /**
     * Recursively localize any {en, ar} maps inside nested arrays/settings.
     */
    public static function localizeRecursive(mixed $value, ?string $locale = null): mixed
    {
        $locale ??= app()->getLocale();

        if (! is_array($value)) {
            return $value;
        }

        if (self::isTranslationMap($value)) {
            return self::pickTranslation($value, $locale);
        }

        $result = [];

        foreach ($value as $key => $item) {
            $result[$key] = self::localizeRecursive($item, $locale);
        }

        return $result;
    }

    /**
     * @param  array<array-key, mixed>  $value
     */
    private static function isTranslationMap(array $value): bool
    {
        if ($value === [] || array_is_list($value)) {
            return false;
        }

        $hasLocaleKey = false;

        foreach ($value as $key => $candidate) {
            if (! in_array($key, ['en', 'ar'], true)) {
                return false;
            }

            if ($candidate !== null && ! is_string($candidate)) {
                return false;
            }

            $hasLocaleKey = true;
        }

        return $hasLocaleKey;
    }

    /**
     * @param  array<string, string|null>  $map
     */
    private static function pickTranslation(array $map, string $locale): ?string
    {
        $preferred = $map[$locale] ?? null;

        if (is_string($preferred) && $preferred !== '') {
            return $preferred;
        }

        $fallback = $map['en'] ?? null;

        if (is_string($fallback) && $fallback !== '') {
            return $fallback;
        }

        foreach ($map as $candidate) {
            if (is_string($candidate) && $candidate !== '') {
                return $candidate;
            }
        }

        foreach ($map as $candidate) {
            if ($candidate === '') {
                return '';
            }
        }

        return null;
    }
}
