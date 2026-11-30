<?php

declare(strict_types=1);

namespace Tests\Feature\Storefront;

use App\Enums\PageType;
use App\Models\Collection;
use App\Models\Page;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class StorefrontSearchAndReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_matches_translated_titles_for_active_products_only(): void
    {
        Product::factory()->active()->create([
            'handle' => 'marble-tray',
            'title' => ['en' => 'Luxury Marble Tray', 'ar' => 'صينية رخام فاخرة'],
        ]);
        Product::factory()->draft()->create([
            'handle' => 'draft-marble',
            'title' => ['en' => 'Draft Marble Piece', 'ar' => 'قطعة رخام مسودة'],
        ]);
        Product::factory()->archived()->create([
            'handle' => 'archived-marble',
            'title' => ['en' => 'Archived Marble Piece', 'ar' => 'قطعة رخام مؤرشفة'],
        ]);

        $this->getJson('/api/v1/search?q=marble')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.handle', 'marble-tray')
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'handle', 'title', 'vendor', 'price', 'compare_at_price', 'available', 'images', 'rating'],
                ],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/search?q='.urlencode('رخام'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.handle', 'marble-tray')
            ->assertJsonPath('data.0.title', 'صينية رخام فاخرة');

        $this->getJson('/api/v1/search?q=')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);
    }

    public function test_search_suggest_respects_entity_limits_and_published_visibility(): void
    {
        Product::factory()->active()->count(8)->create([
            'title' => ['en' => 'Velvet Cushion', 'ar' => 'وسادة مخمل'],
        ]);
        Product::factory()->draft()->create([
            'title' => ['en' => 'Velvet Draft Cushion', 'ar' => 'وسادة مسودة'],
        ]);

        Collection::factory()->count(5)->create([
            'title' => ['en' => 'Velvet Living', 'ar' => 'غرفة مخمل'],
            'is_published' => true,
        ]);
        Collection::factory()->unpublished()->create([
            'title' => ['en' => 'Velvet Hidden', 'ar' => 'مخفي'],
        ]);

        Page::factory()->count(5)->create([
            'type' => PageType::Page,
            'title' => ['en' => 'Velvet Care', 'ar' => 'العناية بالمخمل'],
            'is_published' => true,
        ]);
        Page::factory()->policy()->create([
            'title' => ['en' => 'Velvet Policy', 'ar' => 'سياسة'],
            'is_published' => true,
        ]);

        $this->getJson('/api/v1/search/suggest?q=velvet')
            ->assertOk()
            ->assertJsonCount(6, 'data.products')
            ->assertJsonCount(3, 'data.collections')
            ->assertJsonCount(3, 'data.pages')
            ->assertJsonStructure([
                'data' => [
                    'products' => ['*' => ['id', 'handle', 'title', 'price', 'available', 'images', 'rating']],
                    'collections' => ['*' => ['id', 'handle', 'title', 'products_count']],
                    'pages' => ['*' => ['handle', 'title']],
                ],
            ]);
    }

    public function test_reviews_index_returns_only_published_reviews(): void
    {
        $product = Product::factory()->active()->create(['handle' => 'vase-1']);
        Review::factory()->published()->count(2)->create(['product_id' => $product->id]);
        Review::factory()->unpublished()->create(['product_id' => $product->id]);

        $this->getJson('/api/v1/products/vase-1/reviews')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'author_name', 'rating', 'title', 'body', 'created_at'],
                ],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        $draft = Product::factory()->draft()->create(['handle' => 'draft-vase']);
        $this->getJson("/api/v1/products/{$draft->handle}/reviews")->assertNotFound();
    }

    public function test_review_store_validates_sanitizes_creates_unpublished_and_throttles(): void
    {
        $product = Product::factory()->active()->create(['handle' => 'coffee-set']);

        // Invalid payloads
        $this->postJson('/api/v1/products/coffee-set/reviews', [
            'author_name' => '<b></b>',
            'rating' => 6,
            'body' => 'ok',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['author_name', 'rating', 'body']);

        // Draft product returns 404
        $draft = Product::factory()->draft()->create(['handle' => 'draft-set']);
        $this->postJson("/api/v1/products/{$draft->handle}/reviews", [
            'author_name' => 'Amina',
            'rating' => 5,
            'body' => 'Great quality set.',
        ])->assertNotFound();

        // The invalid and draft requests above also hit throttle:forms; start the window fresh.
        Cache::flush();

        // First 5 valid requests succeed (throttle:forms = 5/min per IP)
        for ($i = 1; $i <= 5; $i++) {
            $response = $this->postJson('/api/v1/products/coffee-set/reviews', [
                'author_name' => "<b>Amina {$i}</b>",
                'rating' => 5,
                'title' => '<script>x</script>Lovely',
                'body' => '<p>Beautiful craftsmanship and fast delivery.</p>',
            ]);

            $response->assertCreated()
                ->assertJsonPath('data.author_name', "Amina {$i}")
                ->assertJsonPath('data.title', 'xLovely')
                ->assertJsonPath('data.body', 'Beautiful craftsmanship and fast delivery.');
        }

        $this->assertDatabaseHas('reviews', [
            'product_id' => $product->id,
            'author_name' => 'Amina 1',
            'is_published' => false,
        ]);

        // 6th request within the same minute is rate-limited
        $this->postJson('/api/v1/products/coffee-set/reviews', [
            'author_name' => 'Amina 6',
            'rating' => 5,
            'body' => 'Should be throttled now.',
        ])->assertTooManyRequests();
    }
}
