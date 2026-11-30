<?php

declare(strict_types=1);

namespace App\Http\Controllers\Commerce;

use App\Actions\Cart\AddToCart;
use App\Actions\Cart\RemoveCartItem;
use App\Actions\Cart\ResolveCart;
use App\Actions\Cart\UpdateCartItem;
use App\Http\Controllers\Controller;
use App\Http\Requests\Commerce\AddToCartRequest;
use App\Http\Requests\Commerce\UpdateCartItemRequest;
use App\Http\Resources\Commerce\CartResource;
use App\Models\CartItem;
use Illuminate\Http\Request;

class CartItemController extends Controller
{
    public function store(AddToCartRequest $request, ResolveCart $resolveCart, AddToCart $addToCart): CartResource
    {
        $cart = $resolveCart->handle($request, createIfMissing: true);
        $validated = $request->validated();

        $updated = $addToCart->handle(
            cart: $cart,
            productId: (int) $validated['product_id'],
            variantId: isset($validated['variant_id']) ? (int) $validated['variant_id'] : null,
            quantity: (int) ($validated['quantity'] ?? 1),
        );

        return new CartResource($updated);
    }

    public function update(
        UpdateCartItemRequest $request,
        CartItem $cartItem,
        ResolveCart $resolveCart,
        UpdateCartItem $updateCartItem,
    ): CartResource {
        $cart = $resolveCart->handle($request, createIfMissing: false);

        if (! $cart->exists || $cartItem->cart_id !== $cart->id) {
            abort(403, 'You do not have access to this cart item.');
        }

        $updated = $updateCartItem->handle($cart, $cartItem, (int) $request->validated('quantity'));

        return new CartResource($updated);
    }

    public function destroy(
        Request $request,
        CartItem $cartItem,
        ResolveCart $resolveCart,
        RemoveCartItem $removeCartItem,
    ): CartResource {
        $cart = $resolveCart->handle($request, createIfMissing: false);

        if (! $cart->exists || $cartItem->cart_id !== $cart->id) {
            abort(403, 'You do not have access to this cart item.');
        }

        $updated = $removeCartItem->handle($cart, $cartItem);

        return new CartResource($updated);
    }
}
