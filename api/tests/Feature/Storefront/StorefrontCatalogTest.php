<?php

declare(strict_types=1);

namespace Tests\Feature\Storefront;

use App\Models\Collection;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\Review;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StorefrontCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_collections_index_returns_published_ordered_collections_and_localizes(): void
    {
        $second = Collection::factory()->create([
            'handle' => 'vases',
            'title' => ['en' => 'Vases', 'ar' => 'مزهريات'],
            'description' => ['en' => '<p>Vase collection</p>', 'ar' => '<p>تشكيلة مزهريات</p>'],
            'sort_order' => 2,
            'is_published' => true,
        ]);
        $first = Collection::factory()->create([
            'handle' => 'mirrors',
            'title' => ['en' => 'Mirrors', 'ar' => 'مرايا'],
            'description' => ['en' => '<p>Mirror collection</p>', 'ar' => '<p>تشكيلة مرايا</p>'],
            'sort_order' => 1,
            'is_published' => true,
        ]);
        Collection::factory()->unpublished()->create(['handle' => 'hidden-col', 'sort_order' => 0]);

        $activeProduct = Product::factory()->active()->create();
        $draftProduct = Product::factory()->draft()->create();
        $first->products()->attach($activeProduct->id, ['position' => 0]);
        $first->products()->attach($draftProduct->id, ['position' => 1]);

        $enResponse = $this->getJson('/api/v1/collections');
        $enResponse->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.handle', 'mirrors')
            ->assertJsonPath('data.0.title', 'Mirrors')
            ->assertJsonPath('data.0.products_count', 1)
            ->assertJsonPath('data.1.handle', 'vases')
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'handle',
                        'title',
                        'description_html',
                        'image' => ['url', 'alt'],
                        'products_count',
                    ],
                ],
            ]);

        $arResponse = $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/collections');
        $arResponse->assertOk()
            ->assertJsonPath('data.0.title', 'مرايا')
            ->assertJsonPath('data.0.description_html', '<p>تشكيلة مرايا</p>');
    }

    public function test_collection_show_returns_exact_shape_and_404_for_unpublished_or_missing(): void
    {
        $collection = Collection::factory()->create(['handle' => 'dining']);
        $unpublished = Collection::factory()->unpublished()->create(['handle' => 'secret']);

        $product = Product::factory()->active()->create([
            'handle' => 'marble-tray',
            'price' => 25000,
            'compare_at_price' => 30000,
            'stock' => 5,
        ]);
        ProductImage::factory()->create(['product_id' => $product->id, 'position' => 0]);
        ProductImage::factory()->create(['product_id' => $product->id, 'position' => 1]);
        ProductImage::factory()->create(['product_id' => $product->id, 'position' => 2]);
        Review::factory()->published()->create(['product_id' => $product->id, 'rating' => 5]);
        Review::factory()->unpublished()->create(['product_id' => $product->id, 'rating' => 1]);

        $collection->products()->attach($product->id, ['position' => 0]);

        $response = $this->getJson('/api/v1/collections/dining');
        $response->assertOk()
            ->assertJsonPath('data.handle', 'dining')
            ->assertJsonCount(2, 'data.products.data.0.images')
            ->assertJsonPath('data.products.data.0.price', ['amount' => 25000, 'currency' => 'AED'])
            ->assertJsonPath('data.products.data.0.compare_at_price', ['amount' => 30000, 'currency' => 'AED'])
            ->assertJsonPath('data.products.data.0.available', true)
            ->assertJsonPath('data.products.data.0.rating.average', 5)
            ->assertJsonPath('data.products.data.0.rating.count', 1)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'handle',
                    'title',
                    'description_html',
                    'image' => ['url', 'alt'],
                    'products_count',
                    'products' => [
                        'data' => [
                            '*' => [
                                'id',
                                'handle',
                                'title',
                                'vendor',
                                'price' => ['amount', 'currency'],
                                'compare_at_price',
                                'available',
                                'images' => [
                                    '*' => ['url', 'alt'],
                                ],
                                'rating' => ['average', 'count'],
                            ],
                        ],
                        'meta' => ['current_page', 'last_page', 'per_page', 'total'],
                    ],
                ],
            ]);

        $this->getJson("/api/v1/collections/{$unpublished->handle}")->assertNotFound();
        $this->getJson('/api/v1/collections/does-not-exist')->assertNotFound();
    }

    public function test_collection_sorting_across_all_modes_and_locales(): void
    {
        $collection = Collection::factory()->create(['handle' => 'sort-test']);

        $p1 = Product::factory()->active()->create([
            'handle' => 'alpha',
            'title' => ['en' => 'Alpha Lamp', 'ar' => 'ياقة'],
            'price' => 30000,
            'created_at' => now()->subDays(3),
        ]);
        $p2 = Product::factory()->active()->create([
            'handle' => 'beta',
            'title' => ['en' => 'Beta Vase', 'ar' => 'أباجورة'],
            'price' => 10000,
            'created_at' => now()->subDays(1),
        ]);
        $p3 = Product::factory()->active()->create([
            'handle' => 'gamma',
            'title' => ['en' => 'Gamma Tray', 'ar' => 'براد'],
            'price' => 20000,
            'created_at' => now()->subDays(2),
        ]);

        // Manual order: p3 (0), p1 (1), p2 (2)
        $collection->products()->attach($p3->id, ['position' => 0]);
        $collection->products()->attach($p1->id, ['position' => 1]);
        $collection->products()->attach($p2->id, ['position' => 2]);

        $order = Order::factory()->create();
        OrderItem::factory()->create(['order_id' => $order->id, 'product_id' => $p2->id, 'quantity' => 5]);
        OrderItem::factory()->create(['order_id' => $order->id, 'product_id' => $p3->id, 'quantity' => 2]);

        $this->getJson('/api/v1/collections/sort-test?sort=manual')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'gamma')
            ->assertJsonPath('data.products.data.1.handle', 'alpha')
            ->assertJsonPath('data.products.data.2.handle', 'beta');

        $this->getJson('/api/v1/collections/sort-test?sort=best-selling')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'beta')
            ->assertJsonPath('data.products.data.1.handle', 'gamma')
            ->assertJsonPath('data.products.data.2.handle', 'alpha');

        $this->getJson('/api/v1/collections/sort-test?sort=price-asc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'beta')
            ->assertJsonPath('data.products.data.2.handle', 'alpha');

        $this->getJson('/api/v1/collections/sort-test?sort=price-desc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'alpha')
            ->assertJsonPath('data.products.data.2.handle', 'beta');

        $this->getJson('/api/v1/collections/sort-test?sort=created-desc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'beta')
            ->assertJsonPath('data.products.data.2.handle', 'alpha');

        $this->getJson('/api/v1/collections/sort-test?sort=created-asc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'alpha')
            ->assertJsonPath('data.products.data.2.handle', 'beta');

        $this->getJson('/api/v1/collections/sort-test?sort=title-asc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'alpha')
            ->assertJsonPath('data.products.data.2.handle', 'gamma');

        $this->getJson('/api/v1/collections/sort-test?sort=title-desc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'gamma')
            ->assertJsonPath('data.products.data.2.handle', 'alpha');

        // Arabic title ordering: أباجورة (beta) < براد (gamma) < ياقة (alpha)
        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/collections/sort-test?sort=title-asc')
            ->assertOk()
            ->assertJsonPath('data.products.data.0.handle', 'beta')
            ->assertJsonPath('data.products.data.1.handle', 'gamma')
            ->assertJsonPath('data.products.data.2.handle', 'alpha');
    }

    public function test_collection_product_type_filter_and_facets(): void
    {
        $collection = Collection::factory()->create(['handle' => 'types']);
        $lamp = Product::factory()->active()->create(['handle' => 'lamp', 'product_type' => 'Lamp', 'price' => 10000]);
        $vase = Product::factory()->active()->create(['handle' => 'vase', 'product_type' => 'Vase', 'price' => 30000]);
        $mirror = Product::factory()->active()->create(['handle' => 'mirror', 'product_type' => 'Mirror', 'price' => 20000]);
        $draft = Product::factory()->draft()->create(['handle' => 'draft-lamp', 'product_type' => 'Lamp', 'price' => 99000]);
        $collection->products()->attach([$lamp->id, $vase->id, $mirror->id, $draft->id]);

        $this->getJson('/api/v1/collections/types?filter[product_type]=Lamp,Vase&sort=price-asc')
            ->assertOk()
            ->assertJsonCount(2, 'data.products.data')
            ->assertJsonPath('data.products.data.0.handle', 'lamp')
            ->assertJsonPath('data.products.data.1.handle', 'vase')
            // Facets describe the whole collection (active products only), not the filtered page.
            ->assertJsonPath('data.facets.product_types', [
                ['value' => 'Lamp', 'count' => 1],
                ['value' => 'Mirror', 'count' => 1],
                ['value' => 'Vase', 'count' => 1],
            ])
            ->assertJsonPath('data.facets.price_range', ['min' => 10000, 'max' => 30000]);

        $this->getJson('/api/v1/collections/types?filter[product_type][]=Mirror')
            ->assertOk()
            ->assertJsonCount(1, 'data.products.data')
            ->assertJsonPath('data.products.data.0.handle', 'mirror');
    }

    public function test_collection_filters_and_pagination_limits(): void
    {
        $collection = Collection::factory()->create(['handle' => 'filter-test']);

        $inStockSimple = Product::factory()->active()->create(['handle' => 'in-simple', 'price' => 15000, 'stock' => 4]);
        $outStockSimple = Product::factory()->active()->outOfStock()->create(['handle' => 'out-simple', 'price' => 25000]);

        $inStockVariantProduct = Product::factory()->active()->outOfStock()->create(['handle' => 'in-variant', 'price' => 35000]);
        ProductVariant::factory()->create(['product_id' => $inStockVariantProduct->id, 'stock' => 3]);

        $outStockVariantProduct = Product::factory()->active()->create(['handle' => 'out-variant', 'price' => 45000, 'stock' => 10]);
        ProductVariant::factory()->create(['product_id' => $outStockVariantProduct->id, 'stock' => 0]);

        $collection->products()->attach([
            $inStockSimple->id => ['position' => 0],
            $outStockSimple->id => ['position' => 1],
            $inStockVariantProduct->id => ['position' => 2],
            $outStockVariantProduct->id => ['position' => 3],
        ]);

        $this->getJson('/api/v1/collections/filter-test?filter[availability]=in')
            ->assertOk()
            ->assertJsonCount(2, 'data.products.data')
            ->assertJsonPath('data.products.data.0.handle', 'in-simple')
            ->assertJsonPath('data.products.data.1.handle', 'in-variant');

        $this->getJson('/api/v1/collections/filter-test?filter[availability]=out')
            ->assertOk()
            ->assertJsonCount(2, 'data.products.data')
            ->assertJsonPath('data.products.data.0.handle', 'out-simple')
            ->assertJsonPath('data.products.data.1.handle', 'out-variant');

        $this->getJson('/api/v1/collections/filter-test?filter[price_min]=20000&filter[price_max]=40000')
            ->assertOk()
            ->assertJsonCount(2, 'data.products.data')
            ->assertJsonPath('data.products.data.0.handle', 'out-simple')
            ->assertJsonPath('data.products.data.1.handle', 'in-variant');

        // Pagination defaults to 24 and caps per_page at 48
        $this->getJson('/api/v1/collections/filter-test')
            ->assertOk()
            ->assertJsonPath('data.products.meta.per_page', 24);

        $this->getJson('/api/v1/collections/filter-test?per_page=100')
            ->assertOk()
            ->assertJsonPath('data.products.meta.per_page', 48);
    }

    public function test_collection_show_respects_strict_query_count_bound(): void
    {
        $collection = Collection::factory()->create(['handle' => 'perf-test']);
        $products = Product::factory()->active()->count(25)->create();

        foreach ($products as $index => $product) {
            ProductImage::factory()->count(2)->create(['product_id' => $product->id]);
            ProductVariant::factory()->count(2)->create(['product_id' => $product->id]);
            Review::factory()->published()->count(2)->create(['product_id' => $product->id]);
            $collection->products()->attach($product->id, ['position' => $index]);
        }

        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $this->getJson('/api/v1/collections/perf-test?per_page=24');

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $response->assertOk()
            ->assertJsonCount(24, 'data.products.data')
            ->assertJsonPath('data.products.meta.total', 25);

        $this->assertLessThanOrEqual(6, count($queries));
    }

    public function test_product_show_returns_ordered_relations_related_products_rating_and_404s(): void
    {
        $publishedCol = Collection::factory()->create([
            'handle' => 'mirrors-col',
            'title' => ['en' => 'Mirrors', 'ar' => 'مرايا'],
            'is_published' => true,
        ]);
        $unpublishedCol = Collection::factory()->unpublished()->create(['handle' => 'hidden-col']);

        $product = Product::factory()->active()->create([
            'handle' => 'arch-mirror',
            'title' => ['en' => 'Arch Mirror', 'ar' => 'مرآة مقوسة'],
            'description' => ['en' => '<p>Brass frame</p>', 'ar' => '<p>إطار نحاسي</p>'],
            'price' => 45000,
        ]);

        ProductImage::factory()->create(['product_id' => $product->id, 'path' => '/cdn/img2.jpg', 'position' => 2]);
        ProductImage::factory()->create(['product_id' => $product->id, 'path' => '/cdn/img1.jpg', 'position' => 0]);

        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'title' => ['en' => 'Large', 'ar' => 'كبير'],
            'position' => 2,
            'stock' => 0,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'title' => ['en' => 'Small', 'ar' => 'صغير'],
            'position' => 0,
            'stock' => 4,
        ]);

        $product->collections()->attach($publishedCol->id, ['position' => 0]);
        $product->collections()->attach($unpublishedCol->id, ['position' => 1]);

        Review::factory()->published()->create(['product_id' => $product->id, 'rating' => 5]);
        Review::factory()->published()->create(['product_id' => $product->id, 'rating' => 4]);
        Review::factory()->unpublished()->create(['product_id' => $product->id, 'rating' => 1]);

        // 10 related active products + 1 draft product in same collection -> capped at 8, excluding self & draft
        $relatedProducts = Product::factory()->active()->count(10)->create();
        foreach ($relatedProducts as $index => $rel) {
            $publishedCol->products()->attach($rel->id, ['position' => $index + 1]);
        }
        $draftSibling = Product::factory()->draft()->create();
        $publishedCol->products()->attach($draftSibling->id, ['position' => 99]);

        $enResponse = $this->getJson('/api/v1/products/arch-mirror');
        $enResponse->assertOk()
            ->assertJsonPath('data.handle', 'arch-mirror')
            ->assertJsonPath('data.title', 'Arch Mirror')
            ->assertJsonPath('data.images.0.url', '/cdn/img1.jpg')
            ->assertJsonPath('data.images.1.url', '/cdn/img2.jpg')
            ->assertJsonPath('data.variants.0.title', 'Small')
            ->assertJsonPath('data.variants.0.available', true)
            ->assertJsonPath('data.variants.1.title', 'Large')
            ->assertJsonPath('data.variants.1.available', false)
            ->assertJsonCount(1, 'data.collections')
            ->assertJsonPath('data.collections.0.handle', 'mirrors-col')
            ->assertJsonPath('data.rating.average', 4.5)
            ->assertJsonPath('data.rating.count', 2)
            ->assertJsonCount(8, 'data.related')
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'handle',
                    'title',
                    'vendor',
                    'price' => ['amount', 'currency'],
                    'compare_at_price',
                    'available',
                    'images' => ['*' => ['url', 'alt']],
                    'rating' => ['average', 'count'],
                    'description_html',
                    'product_type',
                    'tags',
                    'variants' => [
                        '*' => ['id', 'title', 'sku', 'price', 'compare_at_price', 'available', 'options'],
                    ],
                    'collections' => [
                        '*' => ['handle', 'title'],
                    ],
                    'related',
                ],
            ]);

        $relatedHandles = collect($enResponse->json('data.related'))->pluck('handle')->all();
        $this->assertNotContains('arch-mirror', $relatedHandles);
        $this->assertNotContains($draftSibling->handle, $relatedHandles);

        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/products/arch-mirror')
            ->assertOk()
            ->assertJsonPath('data.title', 'مرآة مقوسة')
            ->assertJsonPath('data.description_html', '<p>إطار نحاسي</p>')
            ->assertJsonPath('data.variants.0.title', 'صغير')
            ->assertJsonPath('data.collections.0.title', 'مرايا');

        $draft = Product::factory()->draft()->create(['handle' => 'draft-item']);
        $archived = Product::factory()->archived()->create(['handle' => 'archived-item']);

        $this->getJson("/api/v1/products/{$draft->handle}")->assertNotFound();
        $this->getJson("/api/v1/products/{$archived->handle}")->assertNotFound();
        $this->getJson('/api/v1/products/non-existent')->assertNotFound();
    }
}
