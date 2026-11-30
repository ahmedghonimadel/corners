<?php

declare(strict_types=1);

namespace App\Actions\Orders;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ChangeOrderStatus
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

    public function handle(Order $order, OrderStatus $nextStatus): Order
    {
        return DB::transaction(function () use ($order, $nextStatus): Order {
            $lockedOrder = Order::query()
                ->whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            $currentStatus = $lockedOrder->status;

            if ($currentStatus === $nextStatus) {
                return $lockedOrder;
            }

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

            if ($nextStatus === OrderStatus::Cancelled) {
                $this->restoreStock($lockedOrder);
            }

            $lockedOrder->update(['status' => $nextStatus]);

            return $lockedOrder;
        });
    }

    private function restoreStock(Order $order): void
    {
        $items = $order->items()->get();

        /** @var OrderItem $item */
        foreach ($items as $item) {
            if ($item->product_id === null || $item->quantity <= 0) {
                continue;
            }

            if ($item->variant_title !== null) {
                $variants = ProductVariant::query()
                    ->where('product_id', $item->product_id)
                    ->lockForUpdate()
                    ->get();

                $matchedVariant = $variants->first(function (ProductVariant $variant) use ($item): bool {
                    $titles = is_array($variant->title) ? $variant->title : [];

                    return in_array($item->variant_title, array_filter([
                        $titles['en'] ?? null,
                        $titles['ar'] ?? null,
                        $variant->translate('title'),
                    ], static fn ($value): bool => is_string($value) && $value !== ''), true);
                });

                if ($matchedVariant !== null) {
                    $matchedVariant->increment('stock', (int) $item->quantity);

                    continue;
                }
            }

            $product = Product::withTrashed()
                ->whereKey($item->product_id)
                ->lockForUpdate()
                ->first();

            if ($product !== null) {
                $product->increment('stock', (int) $item->quantity);
            }
        }
    }
}
