<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Commerce\UpdateOrderStatusRequest;
use App\Http\Resources\Commerce\AdminOrderResource;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    /**
     * @var array<string, list<string>>
     */
    private const ALLOWED_TRANSITIONS = [
        OrderStatus::Pending->value => [OrderStatus::Confirmed->value, OrderStatus::Cancelled->value],
        OrderStatus::Confirmed->value => [OrderStatus::Shipped->value, OrderStatus::Cancelled->value],
        OrderStatus::Shipped->value => [OrderStatus::Delivered->value, OrderStatus::Cancelled->value],
        OrderStatus::Delivered->value => [],
        OrderStatus::Cancelled->value => [],
    ];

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

        $order->load(['items', 'user:id,name,email']);

        return new AdminOrderResource($order);
    }

    public function update(UpdateOrderStatusRequest $request, Order $order): AdminOrderResource
    {
        Gate::authorize('update', $order);

        $nextStatus = OrderStatus::from((string) $request->validated('status'));
        $currentStatus = $order->status;

        if ($currentStatus !== $nextStatus) {
            $allowed = self::ALLOWED_TRANSITIONS[$currentStatus->value] ?? [];
            if (! in_array($nextStatus->value, $allowed, true)) {
                throw ValidationException::withMessages([
                    'status' => [sprintf(
                        'Cannot transition order status from "%s" to "%s".',
                        $currentStatus->value,
                        $nextStatus->value,
                    )],
                ]);
            }

            $order->update(['status' => $nextStatus]);
        }

        return new AdminOrderResource($order->fresh(['items', 'user:id,name,email']));
    }
}
