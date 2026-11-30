<?php

declare(strict_types=1);

namespace App\Actions\Checkout;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\ProductStatus;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class PlaceOrder
{
    /**
     * @param  array{
     *     email: string,
     *     phone: string,
     *     payment_method?: string,
     *     shipping_address: array<string, string>,
     *     notes?: string|null
     * }  $data
     */
    public function handle(Cart $cart, ?User $user, array $data): Order
    {
        if (! $cart->exists) {
            throw ValidationException::withMessages([
                'cart' => ['Your cart is empty.'],
            ]);
        }

        return DB::transaction(function () use ($cart, $user, $data): Order {
            $cartItems = $cart->items()
                ->orderBy('product_id')
                ->orderBy('variant_id')
                ->get();

            if ($cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => ['Your cart is empty.'],
                ]);
            }

            $subtotal = 0;
            $orderItemsPayload = [];

            /** @var CartItem $cartItem */
            foreach ($cartItems as $cartItem) {
                $product = Product::query()
                    ->whereKey($cartItem->product_id)
                    ->lockForUpdate()
                    ->first();

                if ($product === null || $product->status !== ProductStatus::Active) {
                    throw ValidationException::withMessages([
                        'cart' => ['One or more products in your cart are no longer available.'],
                    ]);
                }

                $variantTitle = null;

                if ($cartItem->variant_id !== null) {
                    $variant = ProductVariant::query()
                        ->where('product_id', $product->id)
                        ->whereKey($cartItem->variant_id)
                        ->lockForUpdate()
                        ->first();

                    if ($variant === null) {
                        throw ValidationException::withMessages([
                            'cart' => ['One or more selected product variants are no longer available.'],
                        ]);
                    }

                    if ($variant->stock < $cartItem->quantity) {
                        throw ValidationException::withMessages([
                            'cart' => [sprintf('Insufficient stock for "%s".', $product->translate('title') ?? $product->handle)],
                        ]);
                    }

                    $unitPrice = (int) $variant->price;
                    $variantTitle = $variant->translate('title');
                    $variant->decrement('stock', $cartItem->quantity);
                } else {
                    if ($product->stock < $cartItem->quantity) {
                        throw ValidationException::withMessages([
                            'cart' => [sprintf('Insufficient stock for "%s".', $product->translate('title') ?? $product->handle)],
                        ]);
                    }

                    $unitPrice = (int) $product->price;
                    $product->decrement('stock', $cartItem->quantity);
                }

                $lineTotal = $unitPrice * $cartItem->quantity;
                $subtotal += $lineTotal;

                $orderItemsPayload[] = [
                    'product_id' => $product->id,
                    'title' => $product->translate('title') ?? $product->handle,
                    'variant_title' => $variantTitle,
                    'unit_price' => $unitPrice,
                    'quantity' => $cartItem->quantity,
                    'line_total' => $lineTotal,
                ];
            }

            $threshold = (int) config('shop.free_shipping_threshold', 50000);
            $shippingFee = (int) config('shop.shipping_fee', 3000);
            $shipping = $subtotal >= $threshold ? 0 : $shippingFee;
            $total = $subtotal + $shipping;

            $order = Order::query()->create([
                'number' => $this->generateOrderNumber(),
                'user_id' => $user?->id,
                'email' => $data['email'],
                'phone' => $data['phone'],
                'status' => OrderStatus::Pending,
                'payment_method' => PaymentMethod::Cod,
                'subtotal' => $subtotal,
                'shipping' => $shipping,
                'total' => $total,
                'shipping_address' => $data['shipping_address'],
                'notes' => $data['notes'] ?? null,
            ]);

            $order->items()->createMany($orderItemsPayload);
            $cart->items()->delete();
            $cart->touch();

            return $order->load('items');
        });
    }

    private function generateOrderNumber(): string
    {
        $prefix = (string) config('shop.order_number_prefix', 'SH-');
        $start = (int) config('shop.order_number_start', 100001);

        $maxSequence = $start - 1;
        $latest = Order::query()
            ->where('number', 'like', $prefix.'%')
            ->orderByDesc('id')
            ->lockForUpdate()
            ->first();

        if ($latest !== null) {
            $suffix = substr($latest->number, strlen($prefix));
            if ($suffix !== '' && ctype_digit($suffix)) {
                $maxSequence = max($maxSequence, (int) $suffix);
            }
        }

        $next = $maxSequence + 1;
        while (Order::query()->where('number', $prefix.$next)->exists()) {
            $next++;
        }

        return $prefix.$next;
    }
}
