<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReorderProductImagesRequest;
use App\Http\Requests\Admin\StoreProductImageRequest;
use App\Http\Resources\Admin\ProductImageResource;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ProductImageController extends Controller
{
    public function store(StoreProductImageRequest $request, Product $product): JsonResponse
    {
        Gate::authorize('update', $product);

        $validated = $request->validated();
        $path = $request->file('image')->store('products', 'public');

        $maxPosition = $product->images()->max('position');
        $position = $validated['position'] ?? ($maxPosition === null ? 0 : ((int) $maxPosition + 1));

        $image = $product->images()->create([
            'path' => $path,
            'alt' => $validated['alt'] ?? null,
            'position' => (int) $position,
        ]);

        return (new ProductImageResource($image))->response()->setStatusCode(201);
    }

    public function destroy(Product $product, ProductImage $image): Response
    {
        Gate::authorize('update', $product);
        abort_unless($image->product_id === $product->id, 404);

        if (! str_starts_with($image->path, '/') && ! str_starts_with($image->path, 'http')) {
            Storage::disk('public')->delete($image->path);
        }

        $image->delete();

        return response()->noContent();
    }

    public function reorder(ReorderProductImagesRequest $request, Product $product): AnonymousResourceCollection
    {
        Gate::authorize('update', $product);

        /** @var list<int> $ids */
        $ids = array_map('intval', $request->validated('ids'));
        $ownedIds = $product->images()->pluck('id')->all();

        if (array_diff($ids, $ownedIds) !== []) {
            throw ValidationException::withMessages([
                'ids' => ['All image IDs must belong to this product.'],
            ]);
        }

        DB::transaction(function () use ($product, $ids): void {
            foreach ($ids as $position => $id) {
                $product->images()->whereKey($id)->update(['position' => $position]);
            }
        });

        return ProductImageResource::collection($product->images()->ordered()->get());
    }
}
