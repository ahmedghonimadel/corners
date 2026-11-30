<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\FollowUpOutcome;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Sales\StoreCartFollowUpRequest;
use App\Http\Resources\Admin\Sales\CartFollowUpResource;
use App\Models\Cart;
use Illuminate\Http\JsonResponse;

class CartFollowUpController extends Controller
{
    public function store(StoreCartFollowUpRequest $request, Cart $cart): JsonResponse
    {
        abort_unless($cart->isAbandoned(), 404);

        $followUp = $cart->followUps()->create([
            'user_id' => $request->user()?->id,
            'outcome' => FollowUpOutcome::from((string) $request->validated('outcome')),
            'note' => $request->validated('note'),
        ]);

        $followUp->load('user:id,name');

        return (new CartFollowUpResource($followUp))
            ->response()
            ->setStatusCode(201);
    }
}
