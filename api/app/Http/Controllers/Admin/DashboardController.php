<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\AdminOrderResource;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        Gate::authorize('dashboard.view');

        $todayStart = now()->startOfDay();
        $monthStart = now()->startOfMonth();

        $ordersToday = Order::query()
            ->where('created_at', '>=', $todayStart)
            ->count();

        $ordersMonth = Order::query()
            ->where('created_at', '>=', $monthStart)
            ->count();

        $revenueToday = (int) Order::query()
            ->where('created_at', '>=', $todayStart)
            ->where('status', '!=', OrderStatus::Cancelled)
            ->sum('total');

        $revenueMonth = (int) Order::query()
            ->where('created_at', '>=', $monthStart)
            ->where('status', '!=', OrderStatus::Cancelled)
            ->sum('total');

        $pendingOrders = Order::query()
            ->where('status', OrderStatus::Pending)
            ->count();

        $totalProducts = Product::query()->count();

        $topProducts = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.status', '!=', OrderStatus::Cancelled->value)
            ->groupBy('order_items.product_id')
            ->selectRaw('order_items.product_id, MAX(order_items.title) as title, SUM(order_items.quantity) as total_qty, SUM(order_items.line_total) as total_revenue')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(static fn (OrderItem $item): array => [
                'product_id' => $item->product_id !== null ? (int) $item->product_id : null,
                'title' => (string) $item->title,
                'total_qty' => (int) $item->getAttribute('total_qty'),
                'total_revenue' => (int) $item->getAttribute('total_revenue'),
            ])
            ->values()
            ->all();

        $latestOrders = Order::query()
            ->with(['user:id,name,email'])
            ->latest('id')
            ->limit(5)
            ->get();

        return response()->json([
            'data' => [
                'orders_today' => $ordersToday,
                'orders_month' => $ordersMonth,
                'revenue_today' => $revenueToday,
                'revenue_month' => $revenueMonth,
                'pending_orders' => $pendingOrders,
                'total_products' => $totalProducts,
                'top_products' => $topProducts,
                'latest_orders' => AdminOrderResource::collection($latestOrders)->resolve(),
            ],
        ]);
    }
}
