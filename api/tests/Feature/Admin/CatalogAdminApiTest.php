<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Enums\PageType;
use App\Enums\ProductStatus;
use App\Models\Collection;
use App\Models\HomeSection;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CatalogAdminApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');

        $this->customer = User::factory()->create();
        $this->customer->assignRole('customer');
    }

    public function test_unauthenticated_and_unauthorized_users_cannot_access_admin_catalog(): void
    {
        $this->getJson('/api/v1/admin/products')->assertUnauthorized();

        $this->actingAs($this->customer)
            ->getJson('/api/v1/admin/products')
            ->assertForbidden();
    }

    public function test_admin_can_crud_products_with_full_translations(): void
    {
        $collection = Collection::factory()->create();

        $createResponse = $this->actingAs($this->admin)->postJson('/api/v1/admin/products', [
            'handle' => 'luxury-marble-tray',
            'title' => ['en' => 'Luxury Marble Tray', 'ar' => 'صينية رخام فاخرة'],
            'description' => ['en' => '<p>Hand-polished marble</p>', 'ar' => '<p>رخام مصقول يدوياً</p>'],
            'vendor' => 'Shaghaf Home',
            'product_type' => 'Tableware',
            'price' => 24500,
            'compare_at_price' => 29500,
            'stock' => 15,
            'sku' => 'SH-MT-01',
            'status' => ProductStatus::Active->value,
            'tags' => ['marble', 'tray'],
            'collection_ids' => [$collection->id],
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.handle', 'luxury-marble-tray')
            ->assertJsonPath('data.title.en', 'Luxury Marble Tray')
            ->assertJsonPath('data.title.ar', 'صينية رخام فاخرة');

        $productId = $createResponse->json('data.id');

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/products?q=luxury')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($this->admin)
            ->putJson("/api/v1/admin/products/{$productId}", [
                'price' => 26000,
                'title' => ['en' => 'Updated Tray', 'ar' => 'صينية محدثة'],
            ])
            ->assertOk()
            ->assertJsonPath('data.price', 26000)
            ->assertJsonPath('data.title.ar', 'صينية محدثة');

        $this->actingAs($this->admin)
            ->deleteJson("/api/v1/admin/products/{$productId}")
            ->assertNoContent();

        $this->assertSoftDeleted('products', ['id' => $productId]);
    }

    public function test_admin_can_upload_reorder_and_delete_product_images(): void
    {
        Storage::fake('public');
        $product = Product::factory()->create();

        $first = $this->actingAs($this->admin)->postJson("/api/v1/admin/products/{$product->id}/images", [
            'image' => UploadedFile::fake()->image('first.jpg', 600, 600),
            'alt' => ['en' => 'First image', 'ar' => 'الصورة الأولى'],
        ])->assertCreated();

        $second = $this->actingAs($this->admin)->postJson("/api/v1/admin/products/{$product->id}/images", [
            'image' => UploadedFile::fake()->image('second.png', 600, 600),
        ])->assertCreated();

        $firstId = $first->json('data.id');
        $secondId = $second->json('data.id');

        $this->actingAs($this->admin)->postJson("/api/v1/admin/products/{$product->id}/images", [
            'image' => UploadedFile::fake()->create('bad.pdf', 100, 'application/pdf'),
        ])->assertUnprocessable();

        $this->actingAs($this->admin)->putJson("/api/v1/admin/products/{$product->id}/images/reorder", [
            'ids' => [$secondId, $firstId],
        ])->assertOk()
            ->assertJsonPath('data.0.id', $secondId)
            ->assertJsonPath('data.0.position', 0);

        $firstPath = ProductImage::query()->findOrFail($firstId)->path;
        Storage::disk('public')->assertExists($firstPath);

        $this->actingAs($this->admin)
            ->deleteJson("/api/v1/admin/products/{$product->id}/images/{$firstId}")
            ->assertNoContent();

        Storage::disk('public')->assertMissing($firstPath);
    }

    public function test_admin_can_manage_collections_and_sync_products_with_positions(): void
    {
        $p1 = Product::factory()->create();
        $p2 = Product::factory()->create();

        $created = $this->actingAs($this->admin)->postJson('/api/v1/admin/collections', [
            'handle' => 'coffee-essentials',
            'title' => ['en' => 'Coffee Essentials', 'ar' => 'أساسيات القهوة'],
            'is_published' => true,
        ])->assertCreated();

        $collectionId = $created->json('data.id');

        $this->actingAs($this->admin)->putJson("/api/v1/admin/collections/{$collectionId}/products", [
            'products' => [
                ['id' => $p2->id, 'position' => 0],
                ['id' => $p1->id, 'position' => 1],
            ],
        ])->assertOk()
            ->assertJsonPath('data.products.0.id', $p2->id)
            ->assertJsonPath('data.products.0.position', 0)
            ->assertJsonPath('data.products.1.id', $p1->id);
    }

    public function test_admin_can_moderate_reviews_and_manage_pages_blog_menus_settings_and_home_sections(): void
    {
        $review = Review::factory()->pending()->create();
        $this->actingAs($this->admin)
            ->patchJson("/api/v1/admin/reviews/{$review->id}", ['is_published' => true])
            ->assertOk()
            ->assertJsonPath('data.is_published', true);

        $this->actingAs($this->admin)
            ->deleteJson("/api/v1/admin/reviews/{$review->id}")
            ->assertNoContent();

        $page = $this->actingAs($this->admin)->postJson('/api/v1/admin/pages', [
            'type' => PageType::Page->value,
            'handle' => 'about-us',
            'title' => ['en' => 'About Us', 'ar' => 'من نحن'],
            'body' => ['en' => '<p>Story</p>', 'ar' => '<p>قصتنا</p>'],
            'is_published' => true,
        ])->assertCreated();

        Page::factory()->create(['handle' => 'about-us', 'type' => PageType::Policy]);
        $this->actingAs($this->admin)->postJson('/api/v1/admin/pages', [
            'type' => PageType::Page->value,
            'handle' => 'about-us',
            'title' => ['en' => 'Dup', 'ar' => 'مكرر'],
            'body' => ['en' => '<p>Dup</p>', 'ar' => '<p>مكرر</p>'],
        ])->assertUnprocessable();

        $this->actingAs($this->admin)
            ->deleteJson('/api/v1/admin/pages/'.$page->json('data.id'))
            ->assertNoContent();

        $post = $this->actingAs($this->admin)->postJson('/api/v1/admin/blog-posts', [
            'handle' => 'ramadan-table-styling',
            'title' => ['en' => 'Ramadan Styling', 'ar' => 'تنسيق رمضان'],
            'body' => ['en' => '<p>Guide</p>', 'ar' => '<p>دليل</p>'],
        ])->assertCreated();

        $this->actingAs($this->admin)
            ->deleteJson('/api/v1/admin/blog-posts/'.$post->json('data.id'))
            ->assertNoContent();

        Menu::factory()->create(['handle' => 'main-menu']);
        $this->actingAs($this->admin)->putJson('/api/v1/admin/menus/main-menu', [
            'items' => [['title' => ['en' => 'Home', 'ar' => 'الرئيسية'], 'url' => '/', 'children' => []]],
        ])->assertOk()
            ->assertJsonPath('data.items.0.title.ar', 'الرئيسية');

        Setting::factory()->create(['key' => 'contact']);
        $this->actingAs($this->admin)->putJson('/api/v1/admin/settings/contact', [
            'value' => ['email' => 'care@shaghafhome.com'],
        ])->assertOk()
            ->assertJsonPath('data.value.email', 'care@shaghafhome.com');

        $sec1 = HomeSection::factory()->create(['position' => 0]);
        $sec2 = HomeSection::factory()->create(['position' => 1]);
        $this->actingAs($this->admin)->putJson('/api/v1/admin/home-sections/reorder', [
            'ids' => [$sec2->id, $sec1->id],
        ])->assertOk()
            ->assertJsonPath('data.0.id', $sec2->id);
    }
}
