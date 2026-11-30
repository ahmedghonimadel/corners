<?php

declare(strict_types=1);

namespace App\Actions\Cart;

use App\Enums\ProductStatus;
use App\Models\Cart;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Validation\ValidationException;

final class AddToCart
{
    public function __construct(private readonly ResolveCart $resolveCart) {}

    public function handle(Cart $cart, int $productId, ?int $variantId = null, int $quantity = 1): Cart
    {
        $product = Product::query()
            ->where('status', ProductStatus::Active)
            ->find($productId);

        if ($product === null) {
            throw ValidationException::withMessages([
                'product_id' => ['The selected product is not available.'],
            ]);
        }

        $variant = null;
        if ($variantId !== null) {
            $variant = ProductVariant::query()
                ->where('product_id', $product->id)
                ->find($variantId);

            if ($variant === null) {
                throw ValidationException::withMessages([
                    'variant_id' => ['The selected variant does not belong to this product.'],
                ]);
            }
        }

        $availableStock = $variant !== null ? $variant->stock : $product->stock;

        $existingItem = $cart->items()
            ->where('product_id', $product->id)
            ->when(
                $variantId !== null,
                fn ($query) => $query->where('variant_id', $variantId),
                fn ($query) => $query->whereNull('variant_id'),
            )
            ->first();

        $targetQuantity = ($existingItem?->quantity ?? 0) + $quantity;

        if ($availableStock <= 0 || $targetQuantity > $availableStock) {
            throw ValidationException::withMessages([
                'quantity' => ['Insufficient stock available for this product.'],
            ]);
        }

        if ($existingItem !== null) {
            $existingItem->update(['quantity' => $targetQuantity]);
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'variant_id' => $variantId,
                'quantity' => $targetQuantity,
            ]);
        }

        $cart->touch();

        return $this->resolveCart->loadRelations($cart);
    }
}
