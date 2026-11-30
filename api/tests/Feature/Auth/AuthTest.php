<?php

declare(strict_types=1);

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_user_can_register_and_is_assigned_customer_role(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Amira Hassan',
            'email' => 'amira@example.com',
            'phone' => '+971501234567',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'data' => ['id', 'name', 'email', 'phone', 'roles', 'permissions'],
            ])
            ->assertJsonPath('data.email', 'amira@example.com')
            ->assertJsonPath('data.roles', ['customer'])
            ->assertJsonPath('data.permissions', []);

        $user = User::where('email', 'amira@example.com')->firstOrFail();
        $this->assertTrue($user->hasRole('customer'));
        $this->assertAuthenticatedAs($user);
    }

    public function test_register_enforces_password_defaults(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Weak User',
            'email' => 'weak@example.com',
            'password' => 'weakpass',
            'password_confirmation' => 'weakpass',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_user_can_login_and_session_is_regenerated(): void
    {
        $user = User::factory()->create([
            'email' => 'buyer@example.com',
            'password' => 'SecretPass123',
        ]);
        $user->assignRole('customer');

        $this->startSession();
        $initialSessionId = $this->app['session']->getId();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'BUYER@example.com',
            'password' => 'SecretPass123',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.email', 'buyer@example.com')
            ->assertJsonPath('data.roles', ['customer']);

        $this->assertAuthenticatedAs($user);
        $this->assertNotSame($initialSessionId, $this->app['session']->getId());
    }

    public function test_login_returns_generic_error_for_unknown_email_or_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'buyer@example.com',
            'password' => 'SecretPass123',
        ]);

        $wrongPassword = $this->postJson('/api/v1/auth/login', [
            'email' => 'buyer@example.com',
            'password' => 'WrongPassword1',
        ]);

        $unknownEmail = $this->postJson('/api/v1/auth/login', [
            'email' => 'nobody@example.com',
            'password' => 'WrongPassword1',
        ]);

        $wrongPassword->assertUnprocessable()->assertJsonValidationErrors(['email']);
        $unknownEmail->assertUnprocessable()->assertJsonValidationErrors(['email']);
        $this->assertSame($wrongPassword->json('errors.email'), $unknownEmail->json('errors.email'));
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
    {
        User::factory()->create([
            'email' => 'locked@example.com',
            'password' => 'SecretPass123',
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'locked@example.com',
                'password' => 'WrongPassword1',
            ])->assertUnprocessable();
        }

        $this->postJson('/api/v1/auth/login', [
            'email' => 'locked@example.com',
            'password' => 'WrongPassword1',
        ])->assertTooManyRequests();
    }

    public function test_me_requires_authentication_and_returns_roles_and_permissions(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();

        $catalogManager = User::factory()->create();
        $catalogManager->assignRole('catalog-manager');

        $this->actingAs($catalogManager)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.id', $catalogManager->id)
            ->assertJsonPath('data.roles', ['catalog-manager'])
            ->assertJsonFragment(['products.view']);

        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('super-admin');

        $response = $this->actingAs($superAdmin)
            ->getJson('/api/v1/auth/me')
            ->assertOk();

        $this->assertContains('roles.manage', $response->json('data.permissions'));
        $this->assertCount(count(RolesAndPermissionsSeeder::PERMISSIONS), $response->json('data.permissions'));
    }

    public function test_logout_invalidates_session_and_regenerates_csrf_token(): void
    {
        $user = User::factory()->create();

        $this->startSession();
        $tokenBefore = csrf_token();

        // Sanctum only starts a session for requests from the SPA origin.
        $this->actingAs($user)
            ->withHeader('Referer', 'http://localhost:5180/account')
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        // auth:sanctum switches the default guard; the session guard is what logout clears.
        $this->assertGuest('web');
        $this->assertNotSame($tokenBefore, csrf_token());
    }

    public function test_forgot_and_reset_password_flow_uses_frontend_url(): void
    {
        Notification::fake();
        config(['auth.frontend_url' => 'http://localhost:5180']);

        $user = User::factory()->create([
            'email' => 'reset@example.com',
            'password' => 'OldPassword123',
        ]);

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'reset@example.com',
        ])->assertOk();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'missing@example.com',
        ])->assertOk();

        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user): bool {
            $url = (ResetPassword::$createUrlCallback)($user, $notification->token);

            $this->assertStringStartsWith('http://localhost:5180/account/reset-password?', $url);
            $this->assertStringContainsString('token='.urlencode($notification->token), $url);
            $this->assertStringContainsString('email='.urlencode($user->email), $url);

            return true;
        });

        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $token,
            'email' => 'reset@example.com',
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPassword123', $user->fresh()->password));
    }

    public function test_user_can_update_profile_and_password(): void
    {
        $user = User::factory()->create([
            'name' => 'Old Name',
            'email' => 'old@example.com',
            'phone' => '+971500000001',
            'password' => 'OldPassword123',
        ]);

        $this->actingAs($user)
            ->putJson('/api/v1/auth/profile', [
                'name' => 'New Name',
                'email' => 'new@example.com',
                'phone' => '+971509999999',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.email', 'new@example.com')
            ->assertJsonPath('data.phone', '+971509999999');

        $this->actingAs($user)
            ->putJson('/api/v1/auth/password', [
                'current_password' => 'WrongPassword1',
                'password' => 'UpdatedPass123',
                'password_confirmation' => 'UpdatedPass123',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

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
