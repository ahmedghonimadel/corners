<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ProductStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreProductRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Http\Resources\Admin\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Product::class);

        $query = Product::query()->with(['images', 'variants', 'collections']);

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('handle', 'like', $like)
                    ->orWhere('sku', 'like', $like)
                    ->orWhere('title', 'like', $like);
            });
        }

        if ($statusValue = $request->query('status')) {
            $status = ProductStatus::tryFrom((string) $statusValue);
            if ($status !== null) {
                $query->where('status', $status);
            }
        }

        if ($collectionId = $request->query('collection_id')) {
            $query->whereHas('collections', fn ($q) => $q->where('collections.id', (int) $collectionId));
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $products = $query->latest('id')->paginate($perPage);

        return ProductResource::collection($products);
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        Gate::authorize('create', Product::class);

        $validated = $request->validated();

        $product = DB::transaction(function () use ($validated): Product {
            $attributes = Arr::except($validated, ['collection_ids', 'variants']);
            $product = Product::create($attributes);

            if (array_key_exists('collection_ids', $validated)) {
                $product->collections()->sync($validated['collection_ids'] ?? []);
            }

            if (! empty($validated['variants'])) {
                $this->syncVariants($product, $validated['variants']);
            }

            return $product;
        });

        $product->load(['images', 'variants', 'collections']);

        return (new ProductResource($product))->response()->setStatusCode(201);
    }

    public function show(Product $product): ProductResource
    {
        Gate::authorize('view', $product);

        $product->load(['images', 'variants', 'collections']);

        return new ProductResource($product);
    }

    public function update(UpdateProductRequest $request, Product $product): ProductResource
    {
        Gate::authorize('update', $product);

        $validated = $request->validated();

        DB::transaction(function () use ($product, $validated): void {
            $attributes = Arr::except($validated, ['collection_ids', 'variants']);
            if ($attributes !== []) {
                $product->update($attributes);
            }

            if (array_key_exists('collection_ids', $validated)) {
                $product->collections()->sync($validated['collection_ids'] ?? []);
            }

            if (array_key_exists('variants', $validated)) {
                $this->syncVariants($product, $validated['variants'] ?? []);
            }
        });

        return new ProductResource($product->fresh(['images', 'variants', 'collections']));
    }

    public function destroy(Product $product): Response
    {
        Gate::authorize('delete', $product);

        $product->delete();

        return response()->noContent();
    }

    /**
     * @param  array<int, array<string, mixed>>  $variants
     */
    private function syncVariants(Product $product, array $variants): void
    {
        $keptIds = [];

        foreach ($variants as $index => $variantData) {
            $payload = [
                'title' => $variantData['title'],
                'sku' => $variantData['sku'] ?? null,
                'price' => (int) $variantData['price'],
                'compare_at_price' => isset($variantData['compare_at_price']) ? (int) $variantData['compare_at_price'] : null,
                'stock' => (int) ($variantData['stock'] ?? 0),
                'options' => $variantData['options'] ?? [],
                'position' => (int) ($variantData['position'] ?? $index),
            ];

            if (! empty($variantData['id'])) {
                $variant = $product->variants()->whereKey((int) $variantData['id'])->first();
                if ($variant !== null) {
                    $variant->update($payload);
                    $keptIds[] = $variant->id;

                    continue;
                }
            }

            $created = $product->variants()->create($payload);
            $keptIds[] = $created->id;
        }

        $product->variants()->whereNotIn('id', $keptIds)->delete();
    }
}
