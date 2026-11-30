<?php

declare(strict_types=1);

namespace Tests\Feature\Commerce;

use App\Actions\Cart\AddToCart;
use App\Actions\Cart\ClearCart;
use App\Actions\Cart\RemoveCartItem;
use App\Actions\Cart\ResolveCart;
use App\Actions\Cart\UpdateCartItem;
use App\Actions\Checkout\PlaceOrder;
use App\Actions\Forms\SubmitForm;
use App\Enums\FormType;
use App\Enums\OrderStatus;
use App\Models\Cart;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class CommerceActionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_cart_actions_resolve_merge_add_update_remove_and_clear(): void
    {
        $resolveCart = app(ResolveCart::class);
        $addToCart = app(AddToCart::class);
        $updateCartItem = app(UpdateCartItem::class);
        $removeCartItem = app(RemoveCartItem::class);
        $clearCart = app(ClearCart::class);

        $product = Product::factory()->active()->create(['price' => 12000, 'stock' => 5]);
        $token = (string) Str::uuid();

        $readReq = Request::create('/api/v1/cart', 'GET');
        $readReq->headers->set('X-Cart-Token', $token);
        $ephemeral = $resolveCart->handle($readReq, createIfMissing: false);
        $this->assertFalse($ephemeral->exists);
        $this->assertSame($token, $ephemeral->token);

        $writeReq = Request::create('/api/v1/cart/items', 'POST');
        $writeReq->headers->set('X-Cart-Token', $token);
        $cart = $resolveCart->handle($writeReq, createIfMissing: true);
        $this->assertTrue($cart->exists);

        $cart = $addToCart->handle($cart, $product->id, null, 2);
        $this->assertCount(1, $cart->items);
        $item = $cart->items->first();

        $cart = $updateCartItem->handle($cart, $item, 4);
        $this->assertSame(4, $cart->items->first()->quantity);

        $user = User::factory()->create();
        $userCart = Cart::factory()->create(['user_id' => $user->id]);
        $userCart->items()->create(['product_id' => $product->id, 'quantity' => 2]);

        $authReq = Request::create('/api/v1/cart', 'GET');
        $authReq->headers->set('X-Cart-Token', $token);
        $authReq->setUserResolver(static fn (): User => $user);

        $merged = $resolveCart->handle($authReq, createIfMissing: false);
        $this->assertSame($userCart->id, $merged->id);
        $this->assertSame(5, $merged->items->first()->quantity); // clamped to stock 5
        $this->assertDatabaseMissing('carts', ['id' => $cart->id]);

        $merged = $removeCartItem->handle($merged, $merged->items->first());
        $this->assertCount(0, $merged->items);

        $merged = $addToCart->handle($merged, $product->id, null, 1);
        $cleared = $clearCart->handle($merged);
        $this->assertCount(0, $cleared->items);
    }

    public function test_place_order_action_computes_totals_shipping_and_decrements_stock(): void
    {
        $placeOrder = app(PlaceOrder::class);

        $product = Product::factory()->active()->create(['price' => 18000, 'stock' => 6]);
        $variant = ProductVariant::factory()->create(['product_id' => $product->id, 'price' => 21000, 'stock' => 4]);

        $cart = Cart::factory()->create();
        $cart->items()->create(['product_id' => $product->id, 'variant_id' => $variant->id, 'quantity' => 2]);

        $order = $placeOrder->handle($cart, null, [
            'email' => 'buyer@example.com',
            'phone' => '+971501234567',
            'shipping_address' => ['full_name' => 'Buyer', 'city' => 'Dubai', 'address_line1' => 'Street 1'],
        ]);

        $this->assertSame('SH-100001', $order->number);
        $this->assertSame(OrderStatus::Pending, $order->status);
        $this->assertSame(42000, $order->subtotal);
        $this->assertSame(3000, $order->shipping);
        $this->assertSame(45000, $order->total);
        $this->assertSame(2, $variant->fresh()->stock);
        $this->assertDatabaseCount('cart_items', 0);
    }

    public function test_submit_form_action_enforces_honeypot_and_records_metadata(): void
    {
        $submitForm = app(SubmitForm::class);
        $request = Request::create('/api/v1/forms/contact', 'POST', [], [], [], [
            'REMOTE_ADDR' => '192.0.2.10',
            'HTTP_USER_AGENT' => 'ShaghafAgent/1.0',
        ]);

        $submission = $submitForm->handle(FormType::Contact, [
            'name' => 'Nadia',
            'email' => 'nadia@example.com',
            'message' => 'Hello',
            'website' => '',
        ], $request);

        $this->assertSame('192.0.2.10', $submission->ip);
        $this->assertSame('ShaghafAgent/1.0', $submission->user_agent);

        $this->expectException(ValidationException::class);
        $submitForm->handle(FormType::Contact, [
            'name' => 'Bot',
            'email' => 'bot@example.com',
            'message' => 'Spam',
            'website' => 'https://spam.test',
        ], $request);
    }
}
