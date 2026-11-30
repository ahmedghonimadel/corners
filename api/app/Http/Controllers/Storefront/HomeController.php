<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Enums\HomeSectionType;
use App\Enums\ProductStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\HomeSectionResource;
use App\Models\BlogPost;
use App\Models\Collection;
use App\Models\HomeSection;
use App\Models\Product;
use App\Queries\ProductCardQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class HomeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = app()->getLocale();

        /** @var list<array<string, mixed>> $sectionsPayload */
        $sectionsPayload = Cache::remember(
            "storefront:home:{$locale}",
            now()->addMinutes(10),
            function () use ($request): array {
                $sections = HomeSection::query()->active()->ordered()->get();

                $collectionListHandles = [];
                $featuredHandles = [];
                $directProductHandles = [];
                $maxPostsLimit = 0;

                foreach ($sections as $section) {
                    $settings = is_array($section->settings) ? $section->settings : [];

                    match ($section->type) {
                        HomeSectionType::CollectionList => $collectionListHandles = array_merge(
                            $collectionListHandles,
                            $this->extractStringList($settings['collection_handles'] ?? [])
                        ),
                        HomeSectionType::FeaturedCollection => ($handle = $this->extractNonEmptyString($settings['collection_handle'] ?? null)) !== null
                            ? $featuredHandles[] = $handle
                            : null,
                        HomeSectionType::HotSpots => $directProductHandles = array_merge(
                            $directProductHandles,
                            $this->extractSpotProductHandles($settings['spots'] ?? [])
                        ),
                        HomeSectionType::ShopTheLook => $directProductHandles = array_merge(
                            $directProductHandles,
                            $this->extractLookProductHandles($settings['looks'] ?? [])
                        ),
                        HomeSectionType::BlogPosts => $maxPostsLimit = max(
                            $maxPostsLimit,
                            min(max((int) ($settings['limit'] ?? 3), 1), 24)
                        ),
                        default => null,
                    };
                }

                $collectionsByHandle = $this->loadCollectionsByHandle(array_values(array_unique($collectionListHandles)));
                $featuredProductIdsByHandle = $this->loadFeaturedCollectionProductIds(
                    $sections,
                    array_values(array_unique($featuredHandles))
                );
                $productsByHandle = $this->loadProductsInBatch(
                    array_values(array_unique($directProductHandles)),
                    $featuredProductIdsByHandle['all_product_ids']
                );
                $posts = $maxPostsLimit > 0
                    ? BlogPost::query()->published()->ordered()->limit($maxPostsLimit)->get()
                    : collect();

                return $sections->map(function (HomeSection $section) use (
                    $request,
                    $collectionsByHandle,
                    $featuredProductIdsByHandle,
                    $productsByHandle,
                    $posts
                ): array {
                    $settings = is_array($section->settings) ? $section->settings : [];
                    $resolved = [];

                    if ($section->type === HomeSectionType::CollectionList) {
                        $handles = $this->extractStringList($settings['collection_handles'] ?? []);
                        $resolved['collections'] = collect($handles)
                            ->map(static fn (string $handle): ?Collection => $collectionsByHandle->get($handle))
                            ->filter()
                            ->values();
                    } elseif ($section->type === HomeSectionType::FeaturedCollection) {
                        $handle = $this->extractNonEmptyString($settings['collection_handle'] ?? null);
                        $limit = min(max((int) ($settings['limit'] ?? 12), 1), 50);
                        $ids = $handle !== null
                            ? array_slice($featuredProductIdsByHandle['by_handle'][$handle] ?? [], 0, $limit)
                            : [];
                        $resolved['products'] = collect($ids)
                            ->map(static fn (int $id): ?Product => $productsByHandle['by_id']->get($id))
                            ->filter()
                            ->values();
                    } elseif ($section->type === HomeSectionType::HotSpots) {
                        $handles = array_values(array_unique($this->extractSpotProductHandles($settings['spots'] ?? [])));
                        $resolved['products'] = collect($handles)
                            ->map(static fn (string $handle): ?Product => $productsByHandle['by_handle']->get($handle))
                            ->filter()
                            ->values();
                    } elseif ($section->type === HomeSectionType::ShopTheLook) {
                        $handles = array_values(array_unique($this->extractLookProductHandles($settings['looks'] ?? [])));
                        $resolved['products'] = collect($handles)
                            ->map(static fn (string $handle): ?Product => $productsByHandle['by_handle']->get($handle))
                            ->filter()
                            ->values();
                    } elseif ($section->type === HomeSectionType::BlogPosts) {
                        $limit = min(max((int) ($settings['limit'] ?? 3), 1), 24);
                        $resolved['posts'] = $posts->take($limit)->values();
                    }

                    return (new HomeSectionResource($section, $resolved))->resolve($request);
                })->values()->all();
            }
        );

        return response()->json(['data' => $sectionsPayload]);
    }

    /**
     * @param  list<string>  $handles
     * @return SupportCollection<string, Collection>
     */
    private function loadCollectionsByHandle(array $handles): SupportCollection
    {
        if ($handles === []) {
            return collect();
        }

        return Collection::query()
            ->published()
            ->whereIn('handle', $handles)
            ->withCount(['products as products_count' => static fn (Builder $q): Builder => $q->active()])
            ->get()
            ->keyBy('handle');
    }

    /**
     * @param  SupportCollection<int, HomeSection>  $sections
     * @param  list<string>  $featuredHandles
     * @return array{by_handle: array<string, list<int>>, all_product_ids: list<int>}
     */
    private function loadFeaturedCollectionProductIds(SupportCollection $sections, array $featuredHandles): array
    {
        if ($featuredHandles === []) {
            return ['by_handle' => [], 'all_product_ids' => []];
        }

        $maxLimitByHandle = [];
        foreach ($sections as $section) {
            if ($section->type !== HomeSectionType::FeaturedCollection) {
                continue;
            }
            $settings = is_array($section->settings) ? $section->settings : [];
            $handle = $this->extractNonEmptyString($settings['collection_handle'] ?? null);
            if ($handle === null) {
                continue;
            }
            $limit = min(max((int) ($settings['limit'] ?? 12), 1), 50);
            $maxLimitByHandle[$handle] = max($maxLimitByHandle[$handle] ?? 0, $limit);
        }

        $collections = Collection::query()
            ->published()
            ->whereIn('handle', $featuredHandles)
            ->get(['id', 'handle']);

        if ($collections->isEmpty()) {
            return ['by_handle' => [], 'all_product_ids' => []];
        }

        $handleById = $collections->pluck('handle', 'id')->all();

        $pivotRows = DB::table('collection_product')
            ->join('products', 'products.id', '=', 'collection_product.product_id')
            ->whereIn('collection_product.collection_id', array_keys($handleById))
            ->where('products.status', ProductStatus::Active->value)
            ->whereNull('products.deleted_at')
            ->orderBy('collection_product.collection_id')
            ->orderBy('collection_product.position')
            ->orderBy('products.id')
            ->get(['collection_product.collection_id', 'collection_product.product_id']);

        $byHandle = [];
        $allProductIds = [];

        foreach ($pivotRows as $row) {
            $handle = $handleById[(int) $row->collection_id] ?? null;
            if ($handle === null) {
                continue;
            }
            $byHandle[$handle] ??= [];
            $maxLimit = $maxLimitByHandle[$handle] ?? 12;
            if (count($byHandle[$handle]) >= $maxLimit) {
                continue;
            }
            $productId = (int) $row->product_id;
            $byHandle[$handle][] = $productId;
            $allProductIds[$productId] = true;
        }

        return [
            'by_handle' => $byHandle,
            'all_product_ids' => array_keys($allProductIds),
        ];
    }

    /**
     * @param  list<string>  $handles
     * @param  list<int>  $ids
     * @return array{by_id: SupportCollection<int, Product>, by_handle: SupportCollection<string, Product>}
     */
    private function loadProductsInBatch(array $handles, array $ids): array
    {
        if ($handles === [] && $ids === []) {
            return ['by_id' => collect(), 'by_handle' => collect()];
        }

        $query = ProductCardQuery::applyCardIncludes(Product::query()->active());
        $query->where(static function (Builder $q) use ($handles, $ids): void {
            if ($ids !== []) {
                $q->whereIn('products.id', $ids);
            }
            if ($handles !== []) {
                $ids !== []
                    ? $q->orWhereIn('products.handle', $handles)
                    : $q->whereIn('products.handle', $handles);
            }
        });

        $products = $query->get();

        return [
            'by_id' => $products->keyBy('id'),
            'by_handle' => $products->keyBy('handle'),
        ];
    }

    private function extractNonEmptyString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * @return list<string>
     */
    private function extractStringList(mixed $values): array
    {
        if (! is_array($values)) {
            return [];
        }

        $result = [];
        foreach ($values as $value) {
            $normalized = $this->extractNonEmptyString($value);
            if ($normalized !== null) {
                $result[] = $normalized;
            }
        }

        return $result;
    }

    /**
     * @return list<string>
     */
    private function extractSpotProductHandles(mixed $spots): array
    {
        if (! is_array($spots)) {
            return [];
        }

        $handles = [];
        foreach ($spots as $spot) {
            if (! is_array($spot)) {
                continue;
            }
            $handle = $this->extractNonEmptyString($spot['product_handle'] ?? null);
            if ($handle !== null) {
                $handles[] = $handle;
            }
        }

        return $handles;
    }

    /**
     * @return list<string>
     */
    private function extractLookProductHandles(mixed $looks): array
    {
        if (! is_array($looks)) {
            return [];
        }

        $handles = [];
        foreach ($looks as $look) {
            if (! is_array($look)) {
                continue;
            }
            $handles = array_merge($handles, $this->extractSpotProductHandles($look['spots'] ?? []));
        }

        return $handles;
    }
}
