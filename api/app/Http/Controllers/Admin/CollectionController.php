<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCollectionRequest;
use App\Http\Requests\Admin\SyncCollectionProductsRequest;
use App\Http\Requests\Admin\UpdateCollectionRequest;
use App\Http\Resources\Admin\CollectionResource;
use App\Models\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CollectionController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Collection::class);

        $query = Collection::query()->withCount('products')->ordered();

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('handle', 'like', $like)
                    ->orWhere('title', 'like', $like);
            });
        }

        if ($request->has('is_published')) {
            $query->where('is_published', $request->boolean('is_published'));
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return CollectionResource::collection($query->paginate($perPage));
    }

    public function store(StoreCollectionRequest $request): JsonResponse
    {
        Gate::authorize('create', Collection::class);

        $validated = $request->validated();

        $collection = DB::transaction(function () use ($validated): Collection {
            $collection = Collection::create(Arr::except($validated, ['products', 'product_ids']));
            $this->syncProductsFromPayload($collection, $validated);

            return $collection;
        });

        $collection->load(['products.images'])->loadCount('products');

        return (new CollectionResource($collection))->response()->setStatusCode(201);
    }

    public function show(Collection $collection): CollectionResource
    {
        Gate::authorize('view', $collection);

        $collection->load(['products.images'])->loadCount('products');

        return new CollectionResource($collection);
    }

    public function update(UpdateCollectionRequest $request, Collection $collection): CollectionResource
    {
        Gate::authorize('update', $collection);

        $validated = $request->validated();

        DB::transaction(function () use ($collection, $validated): void {
            $attributes = Arr::except($validated, ['products', 'product_ids']);
            if ($attributes !== []) {
                $collection->update($attributes);
            }

            if (array_key_exists('products', $validated) || array_key_exists('product_ids', $validated)) {
                $this->syncProductsFromPayload($collection, $validated);
            }
        });

        return new CollectionResource($collection->fresh(['products.images'])->loadCount('products'));
    }

    public function destroy(Collection $collection): Response
    {
        Gate::authorize('delete', $collection);

        $collection->delete();

        return response()->noContent();
    }

    public function syncProducts(SyncCollectionProductsRequest $request, Collection $collection): CollectionResource
    {
        Gate::authorize('update', $collection);

        $validated = $request->validated();

        DB::transaction(function () use ($collection, $validated): void {
            $this->syncProductsFromPayload($collection, $validated);
        });

        return new CollectionResource($collection->fresh(['products.images'])->loadCount('products'));
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function syncProductsFromPayload(Collection $collection, array $validated): void
    {
        if (array_key_exists('products', $validated)) {
            $syncData = [];
            foreach ($validated['products'] ?? [] as $index => $item) {
                $syncData[(int) $item['id']] = [
                    'position' => (int) ($item['position'] ?? $index),
                ];
            }
            $collection->products()->sync($syncData);

            return;
        }

        if (array_key_exists('product_ids', $validated)) {
            $syncData = [];
            foreach ($validated['product_ids'] ?? [] as $index => $productId) {
                $syncData[(int) $productId] = ['position' => $index];
            }
            $collection->products()->sync($syncData);
        }
    }
}
