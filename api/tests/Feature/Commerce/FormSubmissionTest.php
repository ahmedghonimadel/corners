<?php

declare(strict_types=1);

namespace Tests\Feature\Commerce;

use App\Enums\FormType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FormSubmissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_contact_and_newsletter_forms_store_submission_with_metadata(): void
    {
        $this->withHeader('User-Agent', 'ShaghafTestBrowser/1.0')
            ->postJson('/api/v1/forms/contact', [
                'name' => 'Layla Mansoor',
                'email' => 'layla@example.com',
                'phone' => '+971501234567',
                'message' => 'Do you deliver to Sharjah?',
                'website' => '',
            ])
            ->assertCreated()
            ->assertJsonPath('data.type', FormType::Contact->value)
            ->assertJsonPath('data.payload.message', 'Do you deliver to Sharjah?');

        $this->assertDatabaseHas('form_submissions', [
            'type' => FormType::Contact->value,
            'email' => 'layla@example.com',
            'user_agent' => 'ShaghafTestBrowser/1.0',
        ]);

        $this->postJson('/api/v1/forms/newsletter', [
            'email' => 'subscriber@example.com',
        ])
            ->assertCreated()
            ->assertJsonPath('data.type', FormType::Newsletter->value);
    }

    public function test_form_honeypot_blocks_bots_and_invalid_type_returns_404(): void
    {
        $this->postJson('/api/v1/forms/contact', [
            'name' => 'Spam Bot',
            'email' => 'bot@example.com',
            'message' => 'Buy cheap things',
            'website' => 'https://spam.example.com',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['website']);

        $this->assertDatabaseCount('form_submissions', 0);

        $this->postJson('/api/v1/forms/unknown-form', [
            'email' => 'test@example.com',
        ])->assertNotFound();
    }

    public function test_forms_endpoint_is_rate_limited_after_five_requests(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/forms/newsletter', [
                'email' => "user{$i}@example.com",
            ])->assertCreated();
        }

        $this->postJson('/api/v1/forms/newsletter', [
            'email' => 'user5@example.com',
        ])->assertTooManyRequests();
    }
}
