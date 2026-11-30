<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use App\Models\Cart;
use App\Models\Product;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Every public form sends a hidden `website` honeypot field that must stay
 * empty. This verifies the API rejects it consistently, with a generic 422,
 * on every endpoint the web app sends it to, and that the normal path still
 * works when the field is empty or missing.
 */
class HoneypotTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, array{0: string}>
     */
    public static function endpoints(): array
    {
        return [
            'contact form' => ['forms.contact'],
            'complaint form' => ['forms.complaint'],
            'careers form' => ['forms.careers'],
            'influencer form' => ['forms.influencer'],
            'newsletter form' => ['forms.newsletter'],
            'product review' => ['reviews'],
            'checkout' => ['checkout'],
            'login' => ['login'],
            'register' => ['register'],
            'forgot password' => ['forgot-password'],
            'reset password' => ['reset-password'],
            'update profile' => ['update-profile'],
            'update password' => ['update-password'],
        ];
    }

    #[DataProvider('endpoints')]
    public function test_filled_honeypot_is_rejected_and_empty_honeypot_still_works(string $endpoint): void
    {
        match ($endpoint) {
            'forms.contact' => $this->assertFormHoneypot('contact', [
                'name' => 'Layla Mansoor',
                'email' => 'layla@example.com',
                'phone' => '+971501234567',
                'message' => 'Do you deliver to Sharjah?',
            ]),
            'forms.complaint' => $this->assertFormHoneypot('complaint', [
                'name' => 'Omar Said',
                'email' => 'omar@example.com',
                'subject' => 'Late delivery',
                'details' => 'My order arrived a week late.',
            ]),
            'forms.careers' => $this->assertFormHoneypot('careers', [
                'name' => 'Amina Khalil',
                'email' => 'amina@example.com',
                'role' => 'Interior Stylist',
                'cover_note' => 'I would love to join the team.',
            ]),
            'forms.influencer' => $this->assertFormHoneypot('influencer', [
                'name' => 'Sara Noor',
                'email' => 'sara@example.com',
                'platform' => 'Instagram',
                'handle' => '@sara.home',
                'proposal' => 'Would love to collaborate on a home tour.',
            ]),
            'forms.newsletter' => $this->assertFormHoneypot('newsletter', [
                'email' => 'subscriber@example.com',
            ]),
            'reviews' => $this->assertReviewHoneypot(),
            'checkout' => $this->assertCheckoutHoneypot(),
            'login' => $this->assertLoginHoneypot(),
            'register' => $this->assertRegisterHoneypot(),
            'forgot-password' => $this->assertForgotPasswordHoneypot(),
            'reset-password' => $this->assertResetPasswordHoneypot(),
            'update-profile' => $this->assertUpdateProfileHoneypot(),
            'update-password' => $this->assertUpdatePasswordHoneypot(),
        };
    }

    /**
     * @param  array<string, mixed>  $basePayload
     */
    private function assertFormHoneypot(string $type, array $basePayload): void
    {
        $this->postJson("/api/v1/forms/{$type}", [...$basePayload, 'website' => 'https://spam.example.com'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertDatabaseCount('form_submissions', 0);

        $this->postJson("/api/v1/forms/{$type}", [...$basePayload, 'website' => ''])
            ->assertCreated();

        $this->assertDatabaseCount('form_submissions', 1);
    }

    private function assertReviewHoneypot(): void
    {
        $product = Product::factory()->active()->create(['handle' => 'honeypot-vase']);

        $this->postJson('/api/v1/products/honeypot-vase/reviews', [
            'author_name' => 'Spam Bot',
            'rating' => 5,
            'body' => 'Buy cheap things now.',
            'website' => 'https://spam.example.com',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertDatabaseCount('reviews', 0);

        $this->postJson('/api/v1/products/honeypot-vase/reviews', [
            'author_name' => 'Real Customer',
            'rating' => 5,
            'body' => 'Beautiful craftsmanship and fast delivery.',
        ])
            ->assertCreated();

        $this->assertDatabaseCount('reviews', 1);
    }

    private function assertCheckoutHoneypot(): void
    {
        $product = Product::factory()->active()->create(['stock' => 5]);
        $cart = Cart::factory()->create(['user_id' => null]);
        $cart->items()->create(['product_id' => $product->id, 'quantity' => 1]);

        $payload = [
            'email' => 'buyer@example.com',
            'phone' => '+971501234567',
            'shipping_address' => [
                'full_name' => 'Sara Al Ali',
                'city' => 'Dubai',
                'address_line1' => 'Al Wasl Road, Villa 12',
            ],
        ];

        $this->withHeader('X-Cart-Token', $cart->token)
            ->postJson('/api/v1/checkout', [...$payload, 'website' => 'https://spam.example.com'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('cart_items', 1);

        $this->withHeader('X-Cart-Token', $cart->token)
            ->postJson('/api/v1/checkout', [...$payload, 'website' => ''])
            ->assertCreated();

        $this->assertDatabaseCount('orders', 1);
    }

    private function assertLoginHoneypot(): void
    {
        $user = User::factory()->create([
            'email' => 'buyer@example.com',
            'password' => 'SecretPass123',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'buyer@example.com',
            'password' => 'SecretPass123',
            'website' => 'https://spam.example.com',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertGuest('web');

        $this->postJson('/api/v1/auth/login', [
            'email' => 'buyer@example.com',
            'password' => 'SecretPass123',
        ])
            ->assertOk();

        $this->assertAuthenticatedAs($user);
    }

    private function assertRegisterHoneypot(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Spam Bot',
            'email' => 'bot@example.com',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
            'website' => 'https://spam.example.com',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertDatabaseCount('users', 0);
        $this->assertGuest('web');

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Amira Hassan',
            'email' => 'amira@example.com',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ])
            ->assertCreated();

        $this->assertDatabaseCount('users', 1);
    }

    private function assertForgotPasswordHoneypot(): void
    {
        Notification::fake();

        $user = User::factory()->create(['email' => 'reset@example.com']);

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'reset@example.com',
            'website' => 'https://spam.example.com',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        Notification::assertNothingSent();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'reset@example.com',
        ])
            ->assertOk();

        Notification::assertSentTo($user, ResetPassword::class);
    }

    private function assertResetPasswordHoneypot(): void
    {
        $user = User::factory()->create([
            'email' => 'reset@example.com',
            'password' => 'OldPassword123',
        ]);
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $token,
            'email' => 'reset@example.com',
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
            'website' => 'https://spam.example.com',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertTrue(Hash::check('OldPassword123', $user->fresh()->password));

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $token,
            'email' => 'reset@example.com',
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ])
            ->assertOk();

        $this->assertTrue(Hash::check('NewPassword123', $user->fresh()->password));
    }

    private function assertUpdateProfileHoneypot(): void
    {
        $user = User::factory()->create([
            'name' => 'Old Name',
            'email' => 'old@example.com',
        ]);

        $this->actingAs($user)
            ->putJson('/api/v1/auth/profile', [
                'name' => 'New Name',
                'email' => 'new@example.com',
                'website' => 'https://spam.example.com',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertSame('Old Name', $user->fresh()->name);

        $this->actingAs($user)
            ->putJson('/api/v1/auth/profile', [
                'name' => 'New Name',
                'email' => 'new@example.com',
            ])
            ->assertOk();

        $this->assertSame('New Name', $user->fresh()->name);
    }

    private function assertUpdatePasswordHoneypot(): void
    {
        $user = User::factory()->create([
            'password' => 'OldPassword123',
        ]);

        $this->actingAs($user)
            ->putJson('/api/v1/auth/password', [
                'current_password' => 'OldPassword123',
                'password' => 'UpdatedPass123',
                'password_confirmation' => 'UpdatedPass123',
                'website' => 'https://spam.example.com',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertTrue(Hash::check('OldPassword123', $user->fresh()->password));

        $this->actingAs($user)
            ->putJson('/api/v1/auth/password', [
                'current_password' => 'OldPassword123',
                'password' => 'UpdatedPass123',
                'password_confirmation' => 'UpdatedPass123',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('UpdatedPass123', $user->fresh()->password));
    }
}
