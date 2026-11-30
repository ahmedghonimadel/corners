<?php

declare(strict_types=1);

namespace Tests\Feature\Storefront;

use App\Enums\HomeSectionType;
use App\Enums\PageType;
use App\Models\BlogPost;
use App\Models\Collection;
use App\Models\HomeSection;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StorefrontContentAndHomeTest extends TestCase
{
    use RefreshDatabase;

    public function test_settings_endpoint_returns_localized_shape_and_caches_per_locale(): void
    {
        Setting::factory()->create([
            'key' => 'brand',
            'value' => ['name' => 'SHAGHAF HOME', 'logo' => '/cdn/logo.png', 'logo_white' => null],
        ]);
        Setting::factory()->create([
            'key' => 'announcement',
            'value' => [
                'messages' => [
                    ['en' => 'Free UAE Delivery', 'ar' => 'توصيل مجاني للإمارات'],
                ],
            ],
        ]);
        Setting::factory()->create([
            'key' => 'contact',
            'value' => [
                'email' => 'sales@shaghafhome.com',
                'phone' => '+971500000000',
                'whatsapp' => 'https://wa.me/971500000000',
                'address' => ['en' => 'Dubai, UAE', 'ar' => 'دبي، الإمارات'],
            ],
        ]);
        Setting::factory()->create([
            'key' => 'social',
            'value' => ['instagram' => 'https://instagram.com/shaghafhome'],
        ]);
        Setting::factory()->create([
            'key' => 'text_with_icons',
            'value' => [
                'items' => [
                    [
                        'icon' => 'picto-box',
                        'title' => ['en' => 'Fast Delivery', 'ar' => 'توصيل سريع'],
                        'text' => ['en' => 'Within 48h', 'ar' => 'خلال 48 ساعة'],
                    ],
                ],
            ],
        ]);
        Setting::factory()->create([
            'key' => 'newsletter',
            'value' => [
                'title' => ['en' => 'Join us', 'ar' => 'اشترك معنا'],
                'text' => ['en' => 'Get updates', 'ar' => 'احصل على التحديثات'],
            ],
        ]);

        $this->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonPath('data.brand.name', 'SHAGHAF HOME')
            ->assertJsonPath('data.announcement.messages.0', 'Free UAE Delivery')
            ->assertJsonPath('data.contact.address', 'Dubai, UAE')
            ->assertJsonPath('data.text_with_icons.0.title', 'Fast Delivery')
            ->assertJsonPath('data.newsletter.title', 'Join us')
            ->assertJsonStructure([
                'data' => [
                    'brand' => ['name', 'logo', 'logo_white'],
                    'announcement' => ['messages'],
                    'contact' => ['email', 'phone', 'whatsapp', 'address'],
                    'social',
                    'text_with_icons' => [
                        '*' => ['icon', 'title', 'text'],
                    ],
                    'newsletter' => ['title', 'text'],
                ],
            ]);

        $this->assertTrue(Cache::has('storefront:settings:en'));

        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonPath('data.announcement.messages.0', 'توصيل مجاني للإمارات')
            ->assertJsonPath('data.contact.address', 'دبي، الإمارات')
            ->assertJsonPath('data.text_with_icons.0.title', 'توصيل سريع')
            ->assertJsonPath('data.newsletter.title', 'اشترك معنا');

        $this->assertTrue(Cache::has('storefront:settings:ar'));

        // Verify cached response is served when DB changes within TTL
        Setting::query()->where('key', 'newsletter')->update([
            'value' => [
                'title' => ['en' => 'Changed', 'ar' => 'مغير'],
                'text' => ['en' => 'Changed', 'ar' => 'مغير'],
            ],
        ]);

        $this->flushHeaders()
            ->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonPath('data.newsletter.title', 'Join us');
    }

    public function test_menu_endpoint_returns_localized_tree_caches_per_locale_and_404s(): void
    {
        Menu::factory()->create([
            'handle' => 'main-menu',
            'items' => [
                [
                    'title' => ['en' => 'Mirrors', 'ar' => 'المرايا'],
                    'url' => '/collections/mirrors',
                    'children' => [
                        [
                            'title' => ['en' => 'Arch Mirrors', 'ar' => 'مرايا مقوسة'],
                            'url' => '/collections/arch-mirrors',
                            'children' => [],
                        ],
                    ],
                ],
            ],
        ]);

        $this->getJson('/api/v1/menus/main-menu')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Mirrors')
            ->assertJsonPath('data.0.children.0.title', 'Arch Mirrors')
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'title',
                        'url',
                        'children' => [
                            '*' => ['title', 'url', 'children'],
                        ],
                    ],
                ],
            ]);

        $this->assertTrue(Cache::has('storefront:menu:main-menu:en'));

        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/menus/main-menu')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'المرايا')
            ->assertJsonPath('data.0.children.0.title', 'مرايا مقوسة');

        $this->assertTrue(Cache::has('storefront:menu:main-menu:ar'));

        $this->getJson('/api/v1/menus/non-existent')->assertNotFound();
    }

    public function test_home_endpoint_orders_visible_sections_batches_handles_localizes_settings_and_caches(): void
    {
        $col1 = Collection::factory()->create(['handle' => 'mirrors', 'title' => ['en' => 'Mirrors', 'ar' => 'مرايا']]);
        $col2 = Collection::factory()->create(['handle' => 'vases', 'title' => ['en' => 'Vases', 'ar' => 'مزهريات']]);

        $prod1 = Product::factory()->active()->create(['handle' => 'p-one', 'title' => ['en' => 'Prod One', 'ar' => 'منتج ١']]);
        $prod2 = Product::factory()->active()->create(['handle' => 'p-two', 'title' => ['en' => 'Prod Two', 'ar' => 'منتج ٢']]);
        $draftProd = Product::factory()->draft()->create(['handle' => 'p-draft']);
        ProductImage::factory()->create(['product_id' => $prod1->id]);
        ProductImage::factory()->create(['product_id' => $prod2->id]);

        $col1->products()->attach($prod1->id, ['position' => 0]);
        $col1->products()->attach($draftProd->id, ['position' => 1]);
        $col1->products()->attach($prod2->id, ['position' => 2]);

        BlogPost::factory()->create([
            'handle' => 'post-1',
            'title' => ['en' => 'Blog One', 'ar' => 'مقال ١'],
            'published_at' => now()->subDay(),
        ]);

        HomeSection::factory()->hidden()->create([
            'type' => HomeSectionType::RichText,
            'position' => 0,
        ]);

        HomeSection::factory()->create([
            'type' => HomeSectionType::BlogPosts,
            'position' => 3,
            'is_visible' => true,
            'settings' => [
                'title' => ['en' => 'Journal', 'ar' => 'المدونة'],
                'limit' => 2,
            ],
        ]);

        HomeSection::factory()->create([
            'type' => HomeSectionType::CollectionList,
            'position' => 1,
            'is_visible' => true,
            'settings' => [
                'title' => ['en' => 'Categories', 'ar' => 'الفئات'],
                'collection_handles' => ['vases', 'mirrors'],
            ],
        ]);

        HomeSection::factory()->create([
            'type' => HomeSectionType::FeaturedCollection,
            'position' => 2,
            'is_visible' => true,
            'settings' => [
                'title' => ['en' => 'Featured', 'ar' => 'مميز'],
                'collection_handle' => 'mirrors',
                'limit' => 1,
            ],
        ]);

        HomeSection::factory()->create([
            'type' => HomeSectionType::ShopTheLook,
            'position' => 4,
            'is_visible' => true,
            'settings' => [
                'heading' => ['en' => 'Tap & Shop', 'ar' => 'تسوق الإطلالة'],
                'looks' => [
                    [
                        'image' => '/cdn/look.jpg',
                        'spots' => [
                            ['x' => 50, 'y' => 50, 'product_handle' => 'p-two'],
                        ],
                    ],
                ],
            ],
        ]);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $enResponse = $this->getJson('/api/v1/home');

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $enResponse->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.type', 'collection_list')
            ->assertJsonPath('data.0.settings.title', 'Categories')
            ->assertJsonPath('data.0.collections.0.handle', 'vases')
            ->assertJsonPath('data.0.collections.1.handle', 'mirrors')
            ->assertJsonPath('data.1.type', 'featured_collection')
            ->assertJsonCount(1, 'data.1.products')
            ->assertJsonPath('data.1.products.0.handle', 'p-one')
            ->assertJsonPath('data.2.type', 'blog_posts')
            ->assertJsonPath('data.2.posts.0.handle', 'post-1')
            ->assertJsonPath('data.3.type', 'shop_the_look')
            ->assertJsonPath('data.3.settings.heading', 'Tap & Shop')
            ->assertJsonPath('data.3.products.0.handle', 'p-two');

        $this->assertLessThanOrEqual(10, count($queries));
        $this->assertTrue(Cache::has('storefront:home:en'));

        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/home')
            ->assertOk()
            ->assertJsonPath('data.0.settings.title', 'الفئات')
            ->assertJsonPath('data.0.collections.0.title', 'مزهريات')
            ->assertJsonPath('data.1.products.0.title', 'منتج ١')
            ->assertJsonPath('data.2.posts.0.title', 'مقال ١')
            ->assertJsonPath('data.3.settings.heading', 'تسوق الإطلالة');

        $this->assertTrue(Cache::has('storefront:home:ar'));
    }

    public function test_pages_policies_and_blog_endpoints_return_shapes_and_404s(): void
    {
        Page::factory()->create([
            'handle' => 'about-us',
            'type' => PageType::Page,
            'title' => ['en' => 'About Us', 'ar' => 'من نحن'],
            'body' => ['en' => '<p>About body</p>', 'ar' => '<p>محتوى من نحن</p>'],
            'is_published' => true,
            'seo' => ['title' => ['en' => 'About SEO', 'ar' => 'سيو'], 'description' => ['en' => 'Desc', 'ar' => 'وصف']],
        ]);
        Page::factory()->policy()->create([
            'handle' => 'privacy-policy',
            'title' => ['en' => 'Privacy Policy', 'ar' => 'سياسة الخصوصية'],
            'is_published' => true,
        ]);
        Page::factory()->unpublished()->create(['handle' => 'draft-page', 'type' => PageType::Page]);

        $this->getJson('/api/v1/pages/about-us')
            ->assertOk()
            ->assertJsonPath('data.title', 'About Us')
            ->assertJsonPath('data.seo.title', 'About SEO')
            ->assertJsonStructure([
                'data' => ['handle', 'title', 'body_html', 'seo' => ['title', 'description']],
            ]);

        $this->withHeader('Accept-Language', 'ar')
            ->getJson('/api/v1/pages/about-us')
            ->assertOk()
            ->assertJsonPath('data.title', 'من نحن')
            ->assertJsonPath('data.seo.title', 'سيو');

        $this->flushHeaders()
            ->getJson('/api/v1/policies/privacy-policy')
            ->assertOk()
            ->assertJsonPath('data.title', 'Privacy Policy');

        $this->getJson('/api/v1/pages/privacy-policy')->assertNotFound();
        $this->getJson('/api/v1/policies/about-us')->assertNotFound();
        $this->getJson('/api/v1/pages/draft-page')->assertNotFound();

        $publishedPost = BlogPost::factory()->create([
            'handle' => 'styling-guide',
            'title' => ['en' => 'Styling Guide', 'ar' => 'دليل التنسيق'],
            'published_at' => now()->subDays(2),
        ]);
        BlogPost::factory()->draft()->create(['handle' => 'draft-post']);
        BlogPost::factory()->create(['handle' => 'future-post', 'published_at' => now()->addDay()]);

        $this->getJson('/api/v1/blogs/news/articles')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.handle', 'styling-guide')
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'handle', 'title', 'excerpt', 'image', 'published_at', 'author'],
                ],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        $this->withHeader('Accept-Language', 'ar')
            ->getJson("/api/v1/blogs/news/articles/{$publishedPost->handle}")
            ->assertOk()
            ->assertJsonPath('data.title', 'دليل التنسيق')
            ->assertJsonStructure([
                'data' => ['id', 'handle', 'title', 'excerpt', 'image', 'published_at', 'author', 'body_html'],
            ]);

        $this->getJson('/api/v1/blogs/news/articles/draft-post')->assertNotFound();
        $this->getJson('/api/v1/blogs/news/articles/future-post')->assertNotFound();
    }
}
