<?php

declare(strict_types=1);

namespace App\Actions\Cart;

use App\Models\Cart;
use App\Models\CartItem;

final class RemoveCartItem
{
    public function __construct(private readonly ResolveCart $resolveCart) {}

    public function handle(Cart $cart, CartItem $item): Cart
    {
        if ($item->cart_id !== $cart->id) {
            abort(403, 'You do not have access to this cart item.');
        }

        $item->delete();
        $cart->touch();

        return $this->resolveCart->loadRelations($cart);
    }
}
