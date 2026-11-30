<?php

declare(strict_types=1);

namespace App\Http\Controllers\Commerce;

use App\Actions\Cart\ResolveCart;
use App\Actions\Checkout\PlaceOrder;
use App\Http\Controllers\Controller;
use App\Http\Requests\Commerce\CheckoutRequest;
use App\Http\Resources\Commerce\OrderResource;
use Illuminate\Http\JsonResponse;

class CheckoutController extends Controller
{
    public function __invoke(
        CheckoutRequest $request,
        ResolveCart $resolveCart,
        PlaceOrder $placeOrder,
    ): JsonResponse {
        $cart = $resolveCart->handle($request, createIfMissing: false);
        $user = $request->user('sanctum') ?? $request->user();

        $order = $placeOrder->handle($cart, $user, $request->validated());

        return (new OrderResource($order))->response()->setStatusCode(201);
    }
}
