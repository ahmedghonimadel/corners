<?php

declare(strict_types=1);

namespace Tests\Feature\Commerce;

use App\Enums\ProductStatus;
use App\Models\Cart;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class CartTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_cart_flow_with_token_creates_cart_on_first_write_and_ignores_client_price(): void
    {
        $product = Product::factory()->active()->create([
            'price' => 15000,
            'stock' => 5,
        ]);

        $initial = $this->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.item_count', 0)
            ->assertJsonPath('data.subtotal.amount', 0)
            ->assertJsonPath('data.subtotal.currency', 'AED');

        $token = $initial->json('data.token');
        $this->assertTrue(Str::isUuid((string) $token));
        $this->assertDatabaseCount('carts', 0);

        $added = $this->withHeader('X-Cart-Token', (string) $token)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'quantity' => 2,
                'price' => 100, // tampered client price must be ignored
                'unit_price' => 100,
            ])
            ->assertCreated()
            ->assertJsonPath('data.token', $token)
            ->assertJsonPath('data.item_count', 2)
            ->assertJsonPath('data.items.0.unit_price.amount', 15000)
            ->assertJsonPath('data.items.0.line_total.amount', 30000)
            ->assertJsonPath('data.subtotal.amount', 30000);

        $this->assertDatabaseCount('carts', 1);
        $itemId = $added->json('data.items.0.id');

        $this->withHeader('X-Cart-Token', (string) $token)
            ->patchJson("/api/v1/cart/items/{$itemId}", ['quantity' => 3])
            ->assertOk()
            ->assertJsonPath('data.item_count', 3)
            ->assertJsonPath('data.subtotal.amount', 45000);

        $this->withHeader('X-Cart-Token', (string) $token)
            ->deleteJson("/api/v1/cart/items/{$itemId}")
            ->assertOk()
            ->assertJsonPath('data.item_count', 0);

        $this->withHeader('X-Cart-Token', (string) $token)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'quantity' => 1,
            ])
            ->assertOk()
            ->assertJsonPath('data.item_count', 1);

        $this->withHeader('X-Cart-Token', (string) $token)
            ->deleteJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.item_count', 0);
    }

    public function test_cannot_modify_or_delete_another_carts_items(): void
    {
        $product = Product::factory()->active()->create(['stock' => 10]);

        $victimCart = Cart::factory()->create();
        $victimItem = $victimCart->items()->create([
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        $attackerToken = (string) Str::uuid();

        $this->withHeader('X-Cart-Token', $attackerToken)
            ->patchJson("/api/v1/cart/items/{$victimItem->id}", ['quantity' => 5])
            ->assertForbidden();

        $this->withHeader('X-Cart-Token', $attackerToken)
            ->deleteJson("/api/v1/cart/items/{$victimItem->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('cart_items', [
            'id' => $victimItem->id,
            'quantity' => 1,
        ]);
    }

    public function test_out_of_stock_and_inactive_products_cannot_be_added_to_cart(): void
    {
        $outOfStock = Product::factory()->active()->outOfStock()->create();
        $draft = Product::factory()->draft()->create(['stock' => 10]);
        $limited = Product::factory()->active()->create(['stock' => 2]);
        $variantOutOfStock = ProductVariant::factory()->create([
            'product_id' => $limited->id,
            'stock' => 0,
        ]);

        $token = (string) Str::uuid();

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $outOfStock->id,
                'quantity' => 1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $draft->id,
                'quantity' => 1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['product_id']);

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $limited->id,
                'variant_id' => $variantOutOfStock->id,
                'quantity' => 1,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $limited->id,
                'quantity' => 3,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);
    }

    public function test_guest_cart_merges_into_authenticated_user_cart(): void
    {
        $user = User::factory()->create();
        $user->assignRole('customer');

        $productA = Product::factory()->active()->create(['price' => 10000, 'stock' => 10, 'status' => ProductStatus::Active]);
        $productB = Product::factory()->active()->create(['price' => 20000, 'stock' => 4, 'status' => ProductStatus::Active]);

        $userCart = Cart::factory()->create(['user_id' => $user->id]);
        $userCart->items()->create(['product_id' => $productA->id, 'quantity' => 2]);

        $guestCart = Cart::factory()->create(['user_id' => null]);
        $guestCart->items()->create(['product_id' => $productA->id, 'quantity' => 3]);
        $guestCart->items()->create(['product_id' => $productB->id, 'quantity' => 10]); // clamped to stock 4

        $response = $this->actingAs($user)
            ->withHeader('X-Cart-Token', $guestCart->token)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.token', $userCart->token)
            ->assertJsonPath('data.item_count', 9);

        $this->assertSame(9, $response->json('data.item_count'));
        $this->assertDatabaseMissing('carts', ['id' => $guestCart->id]);
        $this->assertDatabaseHas('cart_items', ['cart_id' => $userCart->id, 'product_id' => $productA->id, 'quantity' => 5]);
        $this->assertDatabaseHas('cart_items', ['cart_id' => $userCart->id, 'product_id' => $productB->id, 'quantity' => 4]);
    }
}
