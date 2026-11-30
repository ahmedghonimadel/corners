<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Orders\ChangeOrderStatus;
use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Commerce\UpdateOrderStatusRequest;
use App\Http\Resources\Commerce\AdminOrderResource;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Order::class);

        $query = Order::query()->with(['user:id,name,email']);

        if ($statusValue = $request->query('status')) {
            $status = OrderStatus::tryFrom((string) $statusValue);
            if ($status !== null) {
                $query->where('status', $status);
            }
        }

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('number', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('phone', 'like', $like);
            });
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return AdminOrderResource::collection($query->latest('id')->paginate($perPage));
    }

    public function show(Order $order): AdminOrderResource
    {
        Gate::authorize('view', $order);

        $order->load(['items', 'user:id,name,email', 'contactAttempts.user:id,name']);

        return new AdminOrderResource($order);
    }

    public function update(
        UpdateOrderStatusRequest $request,
        Order $order,
        ChangeOrderStatus $changeOrderStatus,
    ): AdminOrderResource {
        Gate::authorize('update', $order);

        $nextStatus = OrderStatus::from((string) $request->validated('status'));
        $updatedOrder = $changeOrderStatus->handle($order, $nextStatus);

        return new AdminOrderResource($updatedOrder->fresh(['items', 'user:id,name,email']));
    }
}
