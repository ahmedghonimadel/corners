<?php

declare(strict_types=1);

namespace Tests\Feature\Admin\Sales;

use App\Enums\FollowUpOutcome;
use App\Enums\ProductStatus;
use App\Models\Cart;
use App\Models\CartFollowUp;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class AbandonedCartsTest extends TestCase
{
    use RefreshDatabase;

    private User $sales;

    private User $admin;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->sales = User::factory()->create(['name' => 'Sales Rep']);
        $this->sales->assignRole('sales');

        $this->admin = User::factory()->create(['name' => 'Store Admin']);
        $this->admin->assignRole('admin');

        $this->customer = User::factory()->create(['name' => 'Shopper']);
        $this->customer->assignRole('customer');
    }

    public function test_permission_matrix_for_abandoned_carts_endpoints(): void
    {
        $cart = $this->createAbandonedCart($this->customer, 90);

        // Guest -> 401
        $this->getJson('/api/v1/admin/abandoned-carts')->assertUnauthorized();
        $this->getJson("/api/v1/admin/abandoned-carts/{$cart->id}")->assertUnauthorized();
        $this->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
            'outcome' => FollowUpOutcome::Contacted->value,
        ])->assertUnauthorized();

        // Customer -> 403
        $this->actingAs($this->customer)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertForbidden();
        $this->actingAs($this->customer)
            ->getJson("/api/v1/admin/abandoned-carts/{$cart->id}")
            ->assertForbidden();
        $this->actingAs($this->customer)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Contacted->value,
            ])
            ->assertForbidden();

        // Support (no carts.* permissions) -> 403
        $support = User::factory()->create();
        $support->assignRole('support');
        $this->actingAs($support)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertForbidden();

        // View-only user -> 200 on GET, 403 on POST follow-up
        $viewer = User::factory()->create();
        $viewer->givePermissionTo(Permission::findByName('carts.view', 'web'));
        $this->actingAs($viewer)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertOk();
        $this->actingAs($viewer)
            ->getJson("/api/v1/admin/abandoned-carts/{$cart->id}")
            ->assertOk();
        $this->actingAs($viewer)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Contacted->value,
            ])
            ->assertForbidden();

        // Sales & Admin -> 200 / 201
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertOk();
        $this->actingAs($this->admin)
            ->getJson("/api/v1/admin/abandoned-carts/{$cart->id}")
            ->assertOk();
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Contacted->value,
                'note' => 'Reached on WhatsApp',
            ])
            ->assertCreated();
    }

    public function test_abandoned_filter_excludes_empty_and_fresh_carts_and_orders_newest_first(): void
    {
        config(['shop.abandoned_cart_minutes' => 60]);

        // Empty old cart -> excluded
        $emptyOldCart = Cart::factory()->create(['user_id' => $this->customer->id]);
        $this->setCartTimestamps($emptyOldCart, 120);

        // Fresh cart with items (updated 20 mins ago) -> excluded
        $freshCart = $this->createAbandonedCart($this->customer, 20);

        // Older abandoned cart (updated 180 mins ago) -> included second
        $olderUser = User::factory()->create(['name' => 'Older Customer']);
        $olderCart = $this->createAbandonedCart($olderUser, 180);

        // Newer abandoned cart (updated 70 mins ago) -> included first
        $newerUser = User::factory()->create(['name' => 'Newer Customer']);
        $newerCart = $this->createAbandonedCart($newerUser, 70);

        $response = $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertOk();

        $response->assertJsonCount(2, 'data');
        $response->assertJsonPath('data.0.id', $newerCart->id);
        $response->assertJsonPath('data.1.id', $olderCart->id);

        // Never expose cart token
        $firstRow = $response->json('data.0');
        $this->assertArrayNotHasKey('token', $firstRow);

        // Non-abandoned carts return 404 on show and follow-up
        $this->actingAs($this->sales)
            ->getJson("/api/v1/admin/abandoned-carts/{$emptyOldCart->id}")
            ->assertNotFound();
        $this->actingAs($this->sales)
            ->getJson("/api/v1/admin/abandoned-carts/{$freshCart->id}")
            ->assertNotFound();
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/abandoned-carts/{$freshCart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Contacted->value,
            ])
            ->assertNotFound();
    }

    public function test_value_calculation_items_preview_and_guest_privacy(): void
    {
        $p1 = Product::factory()->create([
            'status' => ProductStatus::Active,
            'title' => ['en' => 'Marble Tray', 'ar' => 'صينية رخام'],
            'price' => 10000,
        ]);
        ProductImage::factory()->create(['product_id' => $p1->id, 'path' => '/cdn/shop/products/tray.jpg', 'position' => 0]);

        $p2 = Product::factory()->create([
            'status' => ProductStatus::Active,
            'title' => ['en' => 'Gold Vase', 'ar' => 'مزهرية ذهبية'],
            'price' => 15000,
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $p2->id,
            'title' => ['en' => 'Large', 'ar' => 'كبير'],
            'price' => 22000,
        ]);

        $p3 = Product::factory()->create([
            'status' => ProductStatus::Active,
            'title' => ['en' => 'Candle Holder', 'ar' => 'حامل شموع'],
            'price' => 5000,
        ]);
        $p4 = Product::factory()->create([
            'status' => ProductStatus::Active,
            'title' => ['en' => 'Table Runner', 'ar' => 'مفرش طاولة'],
            'price' => 8000,
        ]);

        $customerUser = User::factory()->create([
            'name' => 'Amina',
            'email' => 'amina@example.com',
            'phone' => '+971501234567',
        ]);
        $userCart = Cart::factory()->create(['user_id' => $customerUser->id]);
        CartItem::factory()->create(['cart_id' => $userCart->id, 'product_id' => $p1->id, 'variant_id' => null, 'quantity' => 2]); // 20000
        CartItem::factory()->create(['cart_id' => $userCart->id, 'product_id' => $p2->id, 'variant_id' => $variant->id, 'quantity' => 1]); // 22000
        CartItem::factory()->create(['cart_id' => $userCart->id, 'product_id' => $p3->id, 'variant_id' => null, 'quantity' => 3]); // 15000
        CartItem::factory()->create(['cart_id' => $userCart->id, 'product_id' => $p4->id, 'variant_id' => null, 'quantity' => 1]); // 8000
        $this->setCartTimestamps($userCart, 90);

        $guestCart = Cart::factory()->create(['user_id' => null]);
        CartItem::factory()->create(['cart_id' => $guestCart->id, 'product_id' => $p1->id, 'variant_id' => null, 'quantity' => 1]);
        $this->setCartTimestamps($guestCart, 120);

        $res = $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertOk();

        $res->assertJsonPath('data.0.id', $userCart->id)
            ->assertJsonPath('data.0.customer.name', 'Amina')
            ->assertJsonPath('data.0.customer.email', 'amina@example.com')
            ->assertJsonPath('data.0.customer.phone', '+971501234567')
            ->assertJsonPath('data.0.item_count', 7)
            ->assertJsonPath('data.0.value.amount', 65000)
            ->assertJsonPath('data.0.value.currency', 'AED')
            ->assertJsonCount(3, 'data.0.items_preview')
            ->assertJsonPath('data.0.items_preview.0.title', 'Marble Tray')
            ->assertJsonPath('data.0.items_preview.0.image_url', '/cdn/shop/products/tray.jpg')
            ->assertJsonPath('data.0.items_preview.0.quantity', 2)
            ->assertJsonPath('data.1.id', $guestCart->id)
            ->assertJsonPath('data.1.customer', null);

        // Arabic locale translates preview titles
        $this->actingAs($this->sales)
            ->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertOk()
            ->assertJsonPath('data.0.items_preview.0.title', 'صينية رخام');
    }

    public function test_search_status_and_min_value_filters(): void
    {
        $u1 = User::factory()->create([
            'name' => 'Fatima Al Nahyan',
            'email' => 'fatima@example.com',
            'phone' => '+971509998877',
        ]);
        $u2 = User::factory()->create([
            'name' => 'Omar Hassan',
            'email' => 'omar@example.com',
            'phone' => '+971551112233',
        ]);

        $cheap = Product::factory()->create(['status' => ProductStatus::Active, 'price' => 5000]);
        $expensive = Product::factory()->create(['status' => ProductStatus::Active, 'price' => 40000]);

        $c1 = Cart::factory()->create(['user_id' => $u1->id]);
        CartItem::factory()->create(['cart_id' => $c1->id, 'product_id' => $cheap->id, 'quantity' => 1]);
        $this->setCartTimestamps($c1, 80);

        $c2 = Cart::factory()->create(['user_id' => $u2->id]);
        CartItem::factory()->create(['cart_id' => $c2->id, 'product_id' => $expensive->id, 'quantity' => 1]);
        $this->setCartTimestamps($c2, 100);
        CartFollowUp::factory()->create([
            'cart_id' => $c2->id,
            'user_id' => $this->sales->id,
            'outcome' => FollowUpOutcome::NoAnswer,
        ]);

        // Search by name, email, phone
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?search=Fatima')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $c1->id);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?search=omar@example.com')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $c2->id);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?search=509998877')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $c1->id);

        // Status filters
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?status=new')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $c1->id);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?status=followed_up')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $c2->id);

        // min_value filter (in fils)
        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?min_value=20000')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $c2->id);
    }

    public function test_show_and_follow_up_creation_and_validation(): void
    {
        $cart = $this->createAbandonedCart($this->customer, 95);
        $originalUpdatedAt = $cart->updated_at?->toIso8601String();

        // Validation errors
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => 'bogus_outcome',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['outcome']);

        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Contacted->value,
                'note' => str_repeat('a', 1001),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['note']);

        // Valid creation
        $createRes = $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Contacted->value,
                'note' => 'Customer asked for delivery tomorrow.',
            ])
            ->assertCreated();

        $createRes->assertJsonPath('data.outcome', 'contacted')
            ->assertJsonPath('data.note', 'Customer asked for delivery tomorrow.')
            ->assertJsonPath('data.staff_name', 'Sales Rep');

        $this->assertDatabaseHas('cart_follow_ups', [
            'cart_id' => $cart->id,
            'user_id' => $this->sales->id,
            'outcome' => 'contacted',
        ]);

        // Cart updated_at is unchanged after follow-up
        $this->assertSame($originalUpdatedAt, $cart->fresh()->updated_at?->toIso8601String());

        // Second follow-up from admin
        $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/abandoned-carts/{$cart->id}/follow-ups", [
                'outcome' => FollowUpOutcome::Converted->value,
            ])
            ->assertCreated();

        // Detail endpoint includes full items and follow-up history, no token
        $detail = $this->actingAs($this->sales)
            ->getJson("/api/v1/admin/abandoned-carts/{$cart->id}")
            ->assertOk();

        $detail->assertJsonPath('data.follow_up_count', 2)
            ->assertJsonPath('data.latest_follow_up.outcome', 'converted')
            ->assertJsonPath('data.latest_follow_up.staff_name', 'Store Admin')
            ->assertJsonCount(1, 'data.items')
            ->assertJsonCount(2, 'data.follow_ups');

        $this->assertArrayNotHasKey('token', $detail->json('data'));
    }

    public function test_index_has_bounded_query_count_and_no_n_plus_one(): void
    {
        $products = Product::factory()->count(4)->create(['status' => ProductStatus::Active]);
        foreach ($products as $product) {
            ProductImage::factory()->create(['product_id' => $product->id, 'position' => 0]);
        }
        $variant = ProductVariant::factory()->create(['product_id' => $products[0]->id]);

        for ($i = 0; $i < 15; $i++) {
            $user = User::factory()->create();
            $cart = Cart::factory()->create(['user_id' => $user->id]);
            CartItem::factory()->create([
                'cart_id' => $cart->id,
                'product_id' => $products[0]->id,
                'variant_id' => $variant->id,
                'quantity' => 2,
            ]);
            CartItem::factory()->create([
                'cart_id' => $cart->id,
                'product_id' => $products[1]->id,
                'variant_id' => null,
                'quantity' => 1,
            ]);
            CartFollowUp::factory()->create([
                'cart_id' => $cart->id,
                'user_id' => $this->sales->id,
                'outcome' => FollowUpOutcome::NoAnswer,
            ]);
            $this->setCartTimestamps($cart, 120 + $i);
        }

        // Authenticate and warm permission relations on the user instance
        $this->actingAs($this->sales);
        $this->sales->can('carts.view');

        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $this->getJson('/api/v1/admin/abandoned-carts')->assertOk();

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $response->assertJsonCount(15, 'data');
        $this->assertLessThanOrEqual(
            10,
            count($queries),
            'Expected bounded O(1) query count on abandoned carts index, got '.count($queries)
        );
    }

    public function test_index_paginates_at_15_per_page_by_default(): void
    {
        $product = Product::factory()->create(['status' => ProductStatus::Active, 'price' => 10000]);

        for ($i = 0; $i < 17; $i++) {
            $cart = Cart::factory()->create(['user_id' => $this->customer->id]);
            CartItem::factory()->create(['cart_id' => $cart->id, 'product_id' => $product->id, 'quantity' => 1]);
            $this->setCartTimestamps($cart, 70 + $i);
        }

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts')
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.per_page', 15)
            ->assertJsonPath('meta.total', 17)
            ->assertJsonPath('meta.last_page', 2);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/abandoned-carts?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 2);
    }

    private function createAbandonedCart(?User $user, int $minutesAgo): Cart
    {
        $product = Product::factory()->create([
            'status' => ProductStatus::Active,
            'price' => 12000,
        ]);
        ProductImage::factory()->create(['product_id' => $product->id, 'position' => 0]);

        $cart = Cart::factory()->create(['user_id' => $user?->id]);
        CartItem::factory()->create([
            'cart_id' => $cart->id,
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        $this->setCartTimestamps($cart, $minutesAgo);

        return $cart->fresh();
    }

    private function setCartTimestamps(Cart $cart, int $minutesAgo): void
    {
        $timestamp = now()->subMinutes($minutesAgo);
        DB::table('carts')
            ->where('id', $cart->id)
            ->update([
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ]);
        $cart->refresh();
    }
}
