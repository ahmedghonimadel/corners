<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class SecurityHeadersAndCorsTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_responses_include_security_headers(): void
    {
        $response = $this->getJson('/api/v1/auth/me');

        $response->assertUnauthorized()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        $csp = (string) $response->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("default-src 'none'", $csp);
        $this->assertStringContainsString("frame-ancestors 'none'", $csp);
    }

    public function test_set_locale_middleware_supports_only_english_and_arabic(): void
    {
        $this->getJson('/api/v1/auth/me', ['Accept-Language' => 'ar-AE,en;q=0.8'])
            ->assertHeader('Content-Language', 'ar');
        $this->assertSame('ar', app()->getLocale());

        $this->getJson('/api/v1/auth/me?locale=en', ['Accept-Language' => 'ar'])
            ->assertHeader('Content-Language', 'en');
        $this->assertSame('en', app()->getLocale());

        $this->getJson('/api/v1/auth/me?locale=fr', ['Accept-Language' => 'fr-FR'])
            ->assertHeader('Content-Language', 'en');
        $this->assertSame('en', app()->getLocale());
    }

    public function test_cors_allows_configured_frontend_origin_with_credentials_and_blocks_others(): void
    {
        $allowedOrigin = config('cors.allowed_origins')[0] ?? 'http://localhost:5180';

        $allowed = $this->options('/api/v1/auth/login', [], [
            'Origin' => $allowedOrigin,
            'Access-Control-Request-Method' => 'POST',
        ]);

        $allowed->assertHeader('Access-Control-Allow-Origin', $allowedOrigin)
            ->assertHeader('Access-Control-Allow-Credentials', 'true');

        $blocked = $this->options('/api/v1/auth/login', [], [
            'Origin' => 'https://evil.example',
            'Access-Control-Request-Method' => 'POST',
        ]);

        $this->assertNotSame('https://evil.example', $blocked->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_named_rate_limiters_match_contract(): void
    {
        $request = Request::create('/api/v1/test', 'POST', ['email' => 'USER@Example.com'], [], [], [
            'REMOTE_ADDR' => '10.0.0.5',
        ]);

        /** @var Limit $apiLimit */
        $apiLimit = RateLimiter::limiter('api')($request);
        $this->assertSame(120, $apiLimit->maxAttempts);

        /** @var Limit $authLimit */
        $authLimit = RateLimiter::limiter('auth')($request);
        $this->assertSame(5, $authLimit->maxAttempts);
        $this->assertSame('user@example.com|10.0.0.5', $authLimit->key);

        /** @var Limit $formsLimit */
        $formsLimit = RateLimiter::limiter('forms')($request);
        $this->assertSame(5, $formsLimit->maxAttempts);
        $this->assertSame('10.0.0.5', $formsLimit->key);

        /** @var Limit $checkoutLimit */
        $checkoutLimit = RateLimiter::limiter('checkout')($request);
        $this->assertSame(10, $checkoutLimit->maxAttempts);
    }

    public function test_api_throttling_returns_429_when_limit_exceeded(): void
    {
        RateLimiter::for('api', static fn (Request $request): Limit => Limit::perMinute(2)->by($request->ip()));

        // A public endpoint: on protected ones auth runs first and answers 401.
        $this->getJson('/api/v1/collections')->assertOk();
        $this->getJson('/api/v1/collections')->assertOk();
        $this->getJson('/api/v1/collections')
            ->assertTooManyRequests()
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }
}
