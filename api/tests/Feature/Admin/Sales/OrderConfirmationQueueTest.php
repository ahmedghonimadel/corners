<?php

declare(strict_types=1);

namespace Tests\Feature\Admin\Sales;

use App\Enums\ContactOutcome;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\OrderContactAttempt;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class OrderConfirmationQueueTest extends TestCase
{
    use RefreshDatabase;

    private User $sales;

    private User $orderManager;

    private User $admin;

    private User $catalogManager;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->sales = User::factory()->create(['name' => 'Salma Sales']);
        $this->sales->assignRole('sales');

        $this->orderManager = User::factory()->create(['name' => 'Omar Manager']);
        $this->orderManager->assignRole('order-manager');

        $this->admin = User::factory()->create(['name' => 'Amina Admin']);
        $this->admin->assignRole('admin');

        $this->catalogManager = User::factory()->create();
        $this->catalogManager->assignRole('catalog-manager');

        $this->customer = User::factory()->create();
        $this->customer->assignRole('customer');
    }

    public function test_permission_matrix_for_queue_and_contact_attempts(): void
    {
        $order = Order::factory()->create(['status' => OrderStatus::Pending]);

        // Guest: 401
        $this->getJson('/api/v1/admin/order-confirmations')->assertUnauthorized();
        $this->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
            'channel' => 'call',
            'outcome' => ContactOutcome::NoAnswer->value,
        ])->assertUnauthorized();

        // Customer & catalog-manager: 403
        foreach ([$this->customer, $this->catalogManager] as $forbiddenUser) {
            $this->actingAs($forbiddenUser)
                ->getJson('/api/v1/admin/order-confirmations')
                ->assertForbidden();

            $this->actingAs($forbiddenUser)
                ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                    'channel' => 'call',
                    'outcome' => ContactOutcome::NoAnswer->value,
                ])
                ->assertForbidden();
        }

        // sales, order-manager, admin: 200 on index, 201 on store
        foreach ([$this->sales, $this->orderManager, $this->admin] as $allowedUser) {
            $this->actingAs($allowedUser)
                ->getJson('/api/v1/admin/order-confirmations')
                ->assertOk();

            $this->actingAs($allowedUser)
                ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                    'channel' => 'whatsapp',
                    'outcome' => ContactOutcome::NoAnswer->value,
                    'note' => 'Checked by '.$allowedUser->name,
                ])
                ->assertCreated();
        }
    }

    public function test_queue_lists_only_pending_cod_orders_oldest_first_with_expected_shape(): void
    {
        $oldest = Order::factory()->create([
            'number' => 'SH-100001',
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentMethod::Cod,
            'total' => 45000,
            'shipping_address' => [
                'full_name' => 'Noura Al Maktoum',
                'emirate' => 'Dubai',
                'city' => 'Dubai',
                'address_line1' => 'Jumeirah 1',
            ],
            'created_at' => now()->subHours(30),
        ]);
        OrderItem::factory()->create(['order_id' => $oldest->id, 'quantity' => 2]);
        OrderItem::factory()->create(['order_id' => $oldest->id, 'quantity' => 1]);

        $newer = Order::factory()->create([
            'number' => 'SH-100002',
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentMethod::Cod,
            'created_at' => now()->subHours(5),
        ]);

        // Non-pending orders must not appear
        Order::factory()->create(['status' => OrderStatus::Confirmed]);
        Order::factory()->create(['status' => OrderStatus::Shipped]);
        Order::factory()->create(['status' => OrderStatus::Delivered]);
        Order::factory()->create(['status' => OrderStatus::Cancelled]);

        OrderContactAttempt::factory()->create([
            'order_id' => $oldest->id,
            'user_id' => $this->sales->id,
            'channel' => 'call',
            'outcome' => ContactOutcome::NoAnswer,
            'note' => 'Rang twice',
        ]);

        $response = $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $oldest->id)
            ->assertJsonPath('data.0.number', 'SH-100001')
            ->assertJsonPath('data.0.customer_name', 'Noura Al Maktoum')
            ->assertJsonPath('data.0.emirate', 'Dubai')
            ->assertJsonPath('data.0.city', 'Dubai')
            ->assertJsonPath('data.0.total.amount', 45000)
            ->assertJsonPath('data.0.total.currency', 'AED')
            ->assertJsonPath('data.0.item_count', 3)
            ->assertJsonPath('data.0.attempts_count', 1)
            ->assertJsonPath('data.0.latest_attempt.channel', 'call')
            ->assertJsonPath('data.0.latest_attempt.outcome', 'no_answer')
            ->assertJsonPath('data.0.latest_attempt.note', 'Rang twice')
            ->assertJsonPath('data.0.latest_attempt.staff_name', 'Salma Sales')
            ->assertJsonPath('data.1.id', $newer->id)
            ->assertJsonPath('data.1.attempts_count', 0)
            ->assertJsonPath('data.1.latest_attempt', null);

        $this->assertGreaterThanOrEqual(29, $response->json('data.0.age_hours'));
    }

    public function test_queue_filters_by_search_outcome_and_callbacks_due(): void
    {
        $neverContacted = Order::factory()->create([
            'number' => 'SH-200001',
            'email' => 'fatima@example.com',
            'phone' => '+971501112222',
            'shipping_address' => ['full_name' => 'Fatima Hassan', 'city' => 'Sharjah'],
            'status' => OrderStatus::Pending,
        ]);

        $noAnswerLatest = Order::factory()->create([
            'number' => 'SH-200002',
            'email' => 'khalid@example.com',
            'phone' => '+971503334444',
            'shipping_address' => ['full_name' => 'Khalid Ali', 'city' => 'Dubai'],
            'status' => OrderStatus::Pending,
        ]);
        OrderContactAttempt::factory()->create([
            'order_id' => $noAnswerLatest->id,
            'outcome' => ContactOutcome::NoAnswer,
        ]);

        // Had no_answer earlier, but latest is callback_requested (due in the past)
        $callbackDue = Order::factory()->create([
            'number' => 'SH-200003',
            'status' => OrderStatus::Pending,
        ]);
        OrderContactAttempt::factory()->create([
            'order_id' => $callbackDue->id,
            'outcome' => ContactOutcome::NoAnswer,
        ]);
        OrderContactAttempt::factory()->callbackRequested(now()->subMinutes(15))->create([
            'order_id' => $callbackDue->id,
        ]);

        // Callback scheduled in the future (not due yet)
        $callbackFuture = Order::factory()->create([
            'number' => 'SH-200004',
            'status' => OrderStatus::Pending,
        ]);
        OrderContactAttempt::factory()->callbackRequested(now()->addHours(3))->create([
            'order_id' => $callbackFuture->id,
        ]);

        // Search by number, customer name, email, phone
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?search=Fatima')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $neverContacted->id);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?search=503334444')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $noAnswerLatest->id);

        // outcome=none
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?outcome=none')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $neverContacted->id);

        // outcome=no_answer only matches latest attempt == no_answer
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?outcome=no_answer')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $noAnswerLatest->id);

        // due=callbacks_due only matches callback_at <= now
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?due=callbacks_due')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $callbackDue->id);
    }

    public function test_logging_confirmed_attempt_confirms_order_and_removes_from_queue(): void
    {
        $order = Order::factory()->create(['status' => OrderStatus::Pending]);

        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                'channel' => 'whatsapp',
                'outcome' => ContactOutcome::Confirmed->value,
                'note' => 'Confirmed delivery slot for tomorrow evening',
            ])
            ->assertCreated()
            ->assertJsonPath('data.id', $order->id)
            ->assertJsonPath('data.status', OrderStatus::Confirmed->value)
            ->assertJsonPath('data.attempts_count', 1)
            ->assertJsonPath('data.latest_attempt.outcome', ContactOutcome::Confirmed->value)
            ->assertJsonPath('data.latest_attempt.staff_name', 'Salma Sales');

        $this->assertSame(OrderStatus::Confirmed, $order->fresh()->status);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        // The order detail keeps the contact history after a reload.
        $this->actingAs($this->sales)
            ->getJson("/api/v1/admin/orders/{$order->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data.contact_attempts')
            ->assertJsonPath('data.contact_attempts.0.outcome', ContactOutcome::Confirmed->value)
            ->assertJsonPath('data.contact_attempts.0.staff_name', 'Salma Sales');
    }

    public function test_logging_cancelled_attempt_requires_note_and_restores_product_and_variant_stock(): void
    {
        $simpleProduct = Product::factory()->active()->create(['stock' => 4]);
        $parentProduct = Product::factory()->active()->create(['stock' => 10]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $parentProduct->id,
            'title' => ['en' => 'Large Gold', 'ar' => 'ذهبي كبير'],
            'stock' => 3,
        ]);

        $order = Order::factory()->create(['status' => OrderStatus::Pending]);
        OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $simpleProduct->id,
            'variant_title' => null,
            'quantity' => 2,
        ]);
        OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $parentProduct->id,
            'variant_title' => 'Large Gold',
            'quantity' => 1,
        ]);

        // Missing note -> 422
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                'channel' => 'call',
                'outcome' => ContactOutcome::Cancelled->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['note']);

        $this->assertSame(OrderStatus::Pending, $order->fresh()->status);

        // Valid cancellation -> 201, status cancelled, stock restored
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                'channel' => 'call',
                'outcome' => ContactOutcome::Cancelled->value,
                'note' => 'Customer changed their mind',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', OrderStatus::Cancelled->value);

        $this->assertSame(OrderStatus::Cancelled, $order->fresh()->status);
        $this->assertSame(6, $simpleProduct->fresh()->stock);
        $this->assertSame(4, $variant->fresh()->stock);
        $this->assertSame(10, $parentProduct->fresh()->stock);
    }

    public function test_callback_requested_validates_future_callback_at(): void
    {
        $order = Order::factory()->create(['status' => OrderStatus::Pending]);

        // Missing callback_at
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                'channel' => 'call',
                'outcome' => ContactOutcome::CallbackRequested->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['callback_at']);

        // Past callback_at
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                'channel' => 'call',
                'outcome' => ContactOutcome::CallbackRequested->value,
                'callback_at' => now()->subHour()->toIso8601String(),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['callback_at']);

        // Future callback_at
        $future = now()->addHours(4)->startOfMinute();
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                'channel' => 'call',
                'outcome' => ContactOutcome::CallbackRequested->value,
                'callback_at' => $future->toIso8601String(),
                'note' => 'Call after 5pm',
            ])
            ->assertCreated()
            ->assertJsonPath('data.latest_attempt.outcome', ContactOutcome::CallbackRequested->value);

        $this->assertSame(OrderStatus::Pending, $order->fresh()->status);
    }

    public function test_contact_attempt_returns_422_for_non_pending_orders(): void
    {
        foreach ([OrderStatus::Confirmed, OrderStatus::Shipped, OrderStatus::Delivered, OrderStatus::Cancelled] as $status) {
            $order = Order::factory()->create(['status' => $status]);

            $this->actingAs($this->sales)
                ->postJson("/api/v1/admin/orders/{$order->id}/contact-attempts", [
                    'channel' => 'call',
                    'outcome' => ContactOutcome::NoAnswer->value,
                ])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['order']);
        }
    }

    public function test_queue_query_count_is_bounded_and_free_of_n_plus_one(): void
    {
        $orders = Order::factory()->count(15)->create([
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentMethod::Cod,
        ]);

        foreach ($orders as $order) {
            OrderItem::factory()->count(2)->create(['order_id' => $order->id]);
            OrderContactAttempt::factory()->count(2)->create([
                'order_id' => $order->id,
                'user_id' => $this->sales->id,
            ]);
        }

        // Prime permission/auth cache once so we measure only the endpoint queries cleanly
        $this->actingAs($this->sales)->getJson('/api/v1/admin/order-confirmations')->assertOk();

        DB::flushQueryLog();
        DB::enableQueryLog();

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations')
            ->assertOk()
            ->assertJsonCount(15, 'data');

        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertLessThanOrEqual(8, $queryCount, "Expected bounded query count without N+1, got {$queryCount}");
    }

    public function test_admin_order_controller_cancel_restores_stock_and_pagination_is_15(): void
    {
        $product = Product::factory()->active()->create(['stock' => 2]);
        $order = Order::factory()->create(['status' => OrderStatus::Confirmed]);
        OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'variant_title' => null,
            'quantity' => 3,
        ]);

        $this->actingAs($this->orderManager)
            ->patchJson("/api/v1/admin/orders/{$order->id}", [
                'status' => OrderStatus::Cancelled->value,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', OrderStatus::Cancelled->value);

        $this->assertSame(5, $product->fresh()->stock);

        // Pagination at 15 per page
        $linkedUser = User::factory()->create(['name' => 'Zayd Linked']);
        Order::factory()->count(15)->create([
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentMethod::Cod,
        ]);
        Order::factory()->create([
            'user_id' => $linkedUser->id,
            'shipping_address' => ['city' => 'Dubai'],
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentMethod::Cod,
        ]);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations')
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.total', 16)
            ->assertJsonPath('meta.per_page', 15);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/order-confirmations?search=Zayd+Linked')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }
}
