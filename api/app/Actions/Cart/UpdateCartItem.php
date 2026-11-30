<?php

declare(strict_types=1);

namespace App\Actions\Cart;

use App\Enums\ProductStatus;
use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Validation\ValidationException;

final class UpdateCartItem
{
    public function __construct(private readonly ResolveCart $resolveCart) {}

    public function handle(Cart $cart, CartItem $item, int $quantity): Cart
    {
        if ($item->cart_id !== $cart->id) {
            abort(403, 'You do not have access to this cart item.');
        }

        if ($quantity <= 0) {
            $item->delete();
            $cart->touch();

            return $this->resolveCart->loadRelations($cart);
        }

        $item->loadMissing(['product', 'variant']);

        $product = $item->product;
        if ($product === null || $product->status !== ProductStatus::Active) {
            throw ValidationException::withMessages([
                'quantity' => ['This product is no longer available.'],
            ]);
        }

        $availableStock = $item->variant !== null ? $item->variant->stock : $product->stock;

        if ($availableStock <= 0 || $quantity > $availableStock) {
            throw ValidationException::withMessages([
                'quantity' => ['Insufficient stock available for this product.'],
            ]);
        }

        $item->update(['quantity' => $quantity]);
        $cart->touch();

        return $this->resolveCart->loadRelations($cart);
    }
}
