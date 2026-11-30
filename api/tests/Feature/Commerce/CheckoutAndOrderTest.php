<?php

declare(strict_types=1);

namespace Tests\Feature\Commerce;

use App\Enums\OrderStatus;
use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutAndOrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_checkout_creates_order_computes_db_prices_applies_shipping_decrements_stock_and_empties_cart(): void
    {
        $product = Product::factory()->active()->create([
            'price' => 20000, // AED 200
            'stock' => 5,
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price' => 22000, // AED 220
            'stock' => 4,
        ]);

        $cart = Cart::factory()->create(['user_id' => null]);
        $cart->items()->create([
            'product_id' => $product->id,
            'variant_id' => $variant->id,
            'quantity' => 2, // 44000 fils (< 50000 => shipping 3000)
        ]);

        $response = $this->withHeader('X-Cart-Token', $cart->token)
            ->postJson('/api/v1/checkout', [
                'email' => 'guest@example.com',
                'phone' => '+971501234567',
                'payment_method' => 'cod',
                'subtotal' => 100, // tampered client subtotal must be ignored
                'shipping' => 0,
                'total' => 100,
                'shipping_address' => [
                    'full_name' => 'Sara Al Ali',
                    'emirate' => 'Dubai',
                    'city' => 'Dubai',
                    'address_line1' => 'Al Wasl Road, Villa 12',
                ],
                'notes' => 'Leave at reception',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.number', 'SH-100001')
            ->assertJsonPath('data.status', OrderStatus::Pending->value)
            ->assertJsonPath('data.payment_method', 'cod')
            ->assertJsonPath('data.subtotal.amount', 44000)
            ->assertJsonPath('data.shipping.amount', 3000)
            ->assertJsonPath('data.total.amount', 47000)
            ->assertJsonPath('data.items.0.unit_price.amount', 22000)
            ->assertJsonPath('data.items.0.line_total.amount', 44000);

        $this->assertSame(2, $variant->fresh()->stock);
        $this->assertDatabaseCount('cart_items', 0);

        // Second order >= AED 500 gets free shipping and increments order number to SH-100002
        $expensiveProduct = Product::factory()->active()->create([
            'price' => 55000,
            'stock' => 3,
        ]);
        $cart->items()->create([
            'product_id' => $expensiveProduct->id,
            'quantity' => 1,
        ]);

        $this->withHeader('X-Cart-Token', $cart->token)
            ->postJson('/api/v1/checkout', [
                'email' => 'vip@example.com',
                'phone' => '+971509998877',
                'shipping_address' => [
                    'full_name' => 'Omar Zayed',
                    'city' => 'Abu Dhabi',
                    'address_line1' => 'Corniche Tower 4',
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('data.number', 'SH-100002')
            ->assertJsonPath('data.subtotal.amount', 55000)
            ->assertJsonPath('data.shipping.amount', 0)
            ->assertJsonPath('data.total.amount', 55000);

        $this->assertSame(2, $expensiveProduct->fresh()->stock);
    }

    public function test_checkout_fails_when_cart_empty_or_stock_insufficient(): void
    {
        $product = Product::factory()->active()->create(['stock' => 1]);
        $cart = Cart::factory()->create();

        $this->withHeader('X-Cart-Token', $cart->token)
            ->postJson('/api/v1/checkout', [
                'email' => 'buyer@example.com',
                'phone' => '+971501112233',
                'shipping_address' => [
                    'full_name' => 'Buyer',
                    'city' => 'Dubai',
                    'address_line1' => 'Downtown',
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cart']);

        $cart->items()->create(['product_id' => $product->id, 'quantity' => 2]);

        $this->withHeader('X-Cart-Token', $cart->token)
            ->postJson('/api/v1/checkout', [
                'email' => 'buyer@example.com',
                'phone' => '+971501112233',
                'shipping_address' => [
                    'full_name' => 'Buyer',
                    'city' => 'Dubai',
                    'address_line1' => 'Downtown',
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cart']);

        $this->assertSame(1, $product->fresh()->stock);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_account_orders_require_auth_and_enforce_ownership_403(): void
    {
        $owner = User::factory()->create();
        $owner->assignRole('customer');

        $other = User::factory()->create();
        $other->assignRole('customer');

        $ownerOrder = Order::factory()->create(['user_id' => $owner->id, 'number' => 'SH-100010']);
        $otherOrder = Order::factory()->create(['user_id' => $other->id, 'number' => 'SH-100011']);

        $this->getJson('/api/v1/account/orders')->assertUnauthorized();

        $this->actingAs($owner)
            ->getJson('/api/v1/account/orders')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.number', $ownerOrder->number);

        $this->actingAs($owner)
            ->getJson("/api/v1/account/orders/{$ownerOrder->number}")
            ->assertOk()
            ->assertJsonPath('data.number', $ownerOrder->number);

        $this->actingAs($owner)
            ->getJson("/api/v1/account/orders/{$otherOrder->number}")
            ->assertForbidden();
    }
}
