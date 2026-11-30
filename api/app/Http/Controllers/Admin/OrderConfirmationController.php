<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ContactOutcome;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\Sales\OrderConfirmationResource;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OrderConfirmationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        abort_unless($request->user()?->can('orders.confirm'), 403);

        $query = Order::query()
            ->where('status', OrderStatus::Pending)
            ->where('payment_method', PaymentMethod::Cod)
            ->with(['user:id,name', 'latestContactAttempt.user:id,name'])
            ->withCount('contactAttempts')
            ->withSum('items as item_count', 'quantity');

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('number', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('phone', 'like', $like)
                    ->orWhere('shipping_address->name', 'like', $like)
                    ->orWhere('shipping_address->full_name', 'like', $like)
                    ->orWhereHas('user', function ($userQuery) use ($like): void {
                        $userQuery->where('name', 'like', $like);
                    });
            });
        }

        if ($outcomeParam = trim((string) $request->query('outcome', ''))) {
            if ($outcomeParam === 'none') {
                $query->whereDoesntHave('contactAttempts');
            } elseif (($outcome = ContactOutcome::tryFrom($outcomeParam)) !== null) {
                $query->whereHas('latestContactAttempt', function ($attemptQuery) use ($outcome): void {
                    $attemptQuery->where('outcome', $outcome->value);
                });
            }
        }

        if ($request->query('due') === 'callbacks_due') {
            $query->whereHas('latestContactAttempt', function ($attemptQuery): void {
                $attemptQuery->whereNotNull('callback_at')
                    ->where('callback_at', '<=', now());
            });
        }

        $orders = $query->orderBy('created_at', 'asc')
            ->orderBy('id', 'asc')
            ->paginate(15);

        return OrderConfirmationResource::collection($orders);
    }
}
