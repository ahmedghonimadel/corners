<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Orders\ChangeOrderStatus;
use App\Enums\ContactOutcome;
use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Sales\StoreOrderContactAttemptRequest;
use App\Http\Resources\Admin\Sales\OrderConfirmationResource;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderContactAttemptController extends Controller
{
    public function store(
        StoreOrderContactAttemptRequest $request,
        Order $order,
        ChangeOrderStatus $changeOrderStatus,
    ): JsonResponse {
        $updatedOrder = DB::transaction(function () use ($request, $order, $changeOrderStatus): Order {
            $lockedOrder = Order::query()
                ->whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedOrder->status !== OrderStatus::Pending) {
                throw ValidationException::withMessages([
                    'order' => ['Contact attempts can only be logged for pending orders.'],
                ]);
            }

            $outcome = ContactOutcome::from((string) $request->validated('outcome'));
            $callbackAt = $outcome === ContactOutcome::CallbackRequested
                ? $request->date('callback_at')
                : null;

            $lockedOrder->contactAttempts()->create([
                'user_id' => $request->user()?->id,
                'channel' => (string) $request->validated('channel'),
                'outcome' => $outcome,
                'note' => $request->validated('note'),
                'callback_at' => $callbackAt,
            ]);

            if ($outcome === ContactOutcome::Confirmed) {
                $lockedOrder = $changeOrderStatus->handle($lockedOrder, OrderStatus::Confirmed);
            } elseif ($outcome === ContactOutcome::Cancelled) {
                $lockedOrder = $changeOrderStatus->handle($lockedOrder, OrderStatus::Cancelled);
            }

            return $lockedOrder
                ->load(['user:id,name', 'latestContactAttempt.user:id,name'])
                ->loadCount('contactAttempts')
                ->loadSum('items as item_count', 'quantity');
        });

        return (new OrderConfirmationResource($updatedOrder))
            ->response()
            ->setStatusCode(201);
    }
}
