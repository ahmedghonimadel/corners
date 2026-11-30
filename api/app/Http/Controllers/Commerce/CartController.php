<?php

declare(strict_types=1);

namespace App\Http\Controllers\Commerce;

use App\Actions\Cart\ClearCart;
use App\Actions\Cart\ResolveCart;
use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\CartResource;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function show(Request $request, ResolveCart $resolveCart): CartResource
    {
        $cart = $resolveCart->handle($request, createIfMissing: false);

        return new CartResource($cart);
    }

    public function destroy(Request $request, ResolveCart $resolveCart, ClearCart $clearCart): CartResource
    {
        $cart = $resolveCart->handle($request, createIfMissing: false);
        $cleared = $clearCart->handle($cart);

        return new CartResource($cleared);
    }
}
