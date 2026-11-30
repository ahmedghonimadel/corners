<?php

declare(strict_types=1);

namespace App\Actions\Cart;

use App\Models\Cart;

final class ClearCart
{
    public function __construct(private readonly ResolveCart $resolveCart) {}

    public function handle(Cart $cart): Cart
    {
        if ($cart->exists) {
            $cart->items()->delete();
            $cart->touch();
        }

        return $this->resolveCart->loadRelations($cart);
    }
}
