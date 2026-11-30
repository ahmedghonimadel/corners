<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Sales\IndexAbandonedCartsRequest;
use App\Http\Resources\Admin\Sales\AbandonedCartDetailResource;
use App\Http\Resources\Admin\Sales\AbandonedCartResource;
use App\Models\Cart;
use App\Queries\AbandonedCartsQuery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AbandonedCartController extends Controller
{
    public function index(IndexAbandonedCartsRequest $request): AnonymousResourceCollection
    {
        $carts = AbandonedCartsQuery::paginate($request->validated());

        return AbandonedCartResource::collection($carts);
    }

    public function show(Request $request, Cart $cart): AbandonedCartDetailResource
    {
        abort_unless((bool) $request->user()?->can('carts.view'), 403);
        abort_unless($cart->isAbandoned(), 404);

        return new AbandonedCartDetailResource(AbandonedCartsQuery::loadForDetail($cart));
    }
}
