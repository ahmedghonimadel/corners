<?php

declare(strict_types=1);

namespace Tests\Feature\Commerce;

use App\Enums\FormType;
use App\Enums\OrderStatus;
use App\Models\FormSubmission;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCommerceTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private User $support;

    private User $orderManager;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->customer = User::factory()->create();
        $this->customer->assignRole('customer');

        $this->support = User::factory()->create();
        $this->support->assignRole('support');

        $this->orderManager = User::factory()->create();
        $this->orderManager->assignRole('order-manager');
    }

    public function test_admin_orders_enforce_permissions_401_403_and_200(): void
    {
        $order = Order::factory()->create(['status' => OrderStatus::Pending]);

        $this->getJson('/api/v1/admin/orders')->assertUnauthorized();
        $this->actingAs($this->customer)->getJson('/api/v1/admin/orders')->assertForbidden();
        $this->actingAs($this->customer)->patchJson("/api/v1/admin/orders/{$order->id}", [
            'status' => OrderStatus::Confirmed->value,
        ])->assertForbidden();

        // support has orders.view but NOT orders.update
        $this->actingAs($this->support)->getJson('/api/v1/admin/orders')->assertOk();
        $this->actingAs($this->support)->patchJson("/api/v1/admin/orders/{$order->id}", [
            'status' => OrderStatus::Confirmed->value,
        ])->assertForbidden();

        // order-manager has both orders.view and orders.update
        $this->actingAs($this->orderManager)->getJson("/api/v1/admin/orders/{$order->id}")->assertOk();
        $this->actingAs($this->orderManager)->patchJson("/api/v1/admin/orders/{$order->id}", [
            'status' => OrderStatus::Confirmed->value,
        ])->assertOk()
            ->assertJsonPath('data.status', OrderStatus::Confirmed->value);
    }

    public function test_admin_orders_filter_search_and_validate_status_transitions(): void
    {
        $pending = Order::factory()->create([
            'number' => 'SH-100100',
            'email' => 'alpha@example.com',
            'status' => OrderStatus::Pending,
        ]);
        Order::factory()->create([
            'number' => 'SH-100101',
            'email' => 'beta@example.com',
            'status' => OrderStatus::Delivered,
        ]);

        $this->actingAs($this->orderManager)
            ->getJson('/api/v1/admin/orders?status=pending&q=alpha')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.number', 'SH-100100');

        // Disallow skipping pending -> delivered directly
        $this->actingAs($this->orderManager)
            ->patchJson("/api/v1/admin/orders/{$pending->id}", [
                'status' => OrderStatus::Delivered->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        // Valid transition chain: pending -> confirmed -> shipped -> delivered
        $this->actingAs($this->orderManager)
            ->patchJson("/api/v1/admin/orders/{$pending->id}", ['status' => OrderStatus::Confirmed->value])
            ->assertOk();
        $this->actingAs($this->orderManager)
            ->patchJson("/api/v1/admin/orders/{$pending->id}", ['status' => OrderStatus::Shipped->value])
            ->assertOk();
        $this->actingAs($this->orderManager)
            ->patchJson("/api/v1/admin/orders/{$pending->id}", ['status' => OrderStatus::Delivered->value])
            ->assertOk();

        // Terminal state cannot revert
        $this->actingAs($this->orderManager)
            ->patchJson("/api/v1/admin/orders/{$pending->id}", ['status' => OrderStatus::Cancelled->value])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);
    }

    public function test_admin_form_submissions_can_be_filtered_viewed_and_marked_handled(): void
    {
        $contact = FormSubmission::factory()->create(['type' => FormType::Contact]);
        FormSubmission::factory()->handled()->create(['type' => FormType::Newsletter]);

        $this->actingAs($this->orderManager)->getJson('/api/v1/admin/form-submissions')->assertForbidden();

        $this->actingAs($this->support)
            ->getJson('/api/v1/admin/form-submissions?type=contact&handled=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $contact->id);

        $this->actingAs($this->support)
            ->getJson("/api/v1/admin/form-submissions/{$contact->id}")
            ->assertOk()
            ->assertJsonPath('data.handled_at', null);

        $response = $this->actingAs($this->support)
            ->patchJson("/api/v1/admin/form-submissions/{$contact->id}", ['handled' => true])
            ->assertOk();

        $this->assertNotNull($response->json('data.handled_at'));
    }

    public function test_admin_dashboard_returns_order_revenue_top_products_and_latest_orders(): void
    {
        $product = Product::factory()->active()->create(['title' => ['en' => 'Marble Tray', 'ar' => 'صينية']]);

        $completedOrder = Order::factory()->create([
            'status' => OrderStatus::Confirmed,
            'subtotal' => 40000,
            'shipping' => 3000,
            'total' => 43000,
        ]);
        OrderItem::query()->create([
            'order_id' => $completedOrder->id,
            'product_id' => $product->id,
            'title' => 'Marble Tray',
            'unit_price' => 20000,
            'quantity' => 2,
            'line_total' => 40000,
        ]);

        Order::factory()->create([
            'status' => OrderStatus::Cancelled,
            'subtotal' => 90000,
            'shipping' => 0,
            'total' => 90000,
        ]);

        $this->actingAs($this->customer)->getJson('/api/v1/admin/dashboard')->assertForbidden();

        $this->actingAs($this->orderManager)
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.orders_today', 2)
            ->assertJsonPath('data.orders_month', 2)
            ->assertJsonPath('data.revenue_month', 43000)
            ->assertJsonPath('data.top_products.0.product_id', $product->id)
            ->assertJsonPath('data.top_products.0.total_qty', 2)
            ->assertJsonCount(2, 'data.latest_orders');
    }
}
