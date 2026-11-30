<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Enums\FormType;
use App\Enums\HomeSectionType;
use App\Enums\PageType;
use App\Enums\ProductStatus;
use App\Http\Controllers\Admin\BlogPostController;
use App\Http\Controllers\Admin\CollectionController;
use App\Http\Controllers\Admin\HomeSectionController;
use App\Http\Controllers\Admin\MenuController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\ProductImageController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Requests\Admin\ReorderHomeSectionsRequest;
use App\Http\Requests\Admin\ReorderProductImagesRequest;
use App\Http\Requests\Admin\StoreBlogPostRequest;
use App\Http\Requests\Admin\StoreCollectionRequest;
use App\Http\Requests\Admin\StorePageRequest;
use App\Http\Requests\Admin\StoreProductImageRequest;
use App\Http\Requests\Admin\StoreProductRequest;
use App\Http\Requests\Admin\SyncCollectionProductsRequest;
use App\Http\Requests\Admin\UpdateBlogPostRequest;
use App\Http\Requests\Admin\UpdateHomeSectionRequest;
use App\Http\Requests\Admin\UpdateMenuRequest;
use App\Http\Requests\Admin\UpdatePageRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Http\Requests\Admin\UpdateReviewRequest;
use App\Http\Requests\Admin\UpdateSettingRequest;
use App\Models\BlogPost;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Collection;
use App\Models\FormSubmission;
use App\Models\HomeSection;
use App\Models\Menu;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Page;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\Review;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Tests\TestCase;

class CatalogModelsAndPoliciesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_has_translations_resolves_locale_and_falls_back_to_english(): void
    {
        $product = Product::factory()->create([
            'title' => ['en' => 'Marble Tray', 'ar' => 'صينية رخام'],
            'description' => ['en' => '<p>English only</p>', 'ar' => ''],
        ]);

        app()->setLocale('ar');
        $this->assertSame('صينية رخام', $product->translate('title'));
        $this->assertSame('<p>English only</p>', $product->translate('description'));

        app()->setLocale('en');
        $this->assertSame('Marble Tray', $product->translate('title'));
        $this->assertSame('صينية رخام', $product->translate('title', 'ar'));
    }

    public function test_all_model_factories_and_scopes_work_under_strict_mode(): void
    {
        $user = User::factory()->create();
        $collection = Collection::factory()->create(['is_published' => true, 'sort_order' => 1]);
        Collection::factory()->unpublished()->create(['sort_order' => 2]);

        $activeProduct = Product::factory()->active()->create();
        $draftProduct = Product::factory()->draft()->create();

        $collection->products()->attach($activeProduct->id, ['position' => 0]);

        $image = ProductImage::factory()->create(['product_id' => $activeProduct->id, 'position' => 0]);
        $variant = ProductVariant::factory()->create(['product_id' => $activeProduct->id, 'position' => 0]);

        Review::factory()->published()->create(['product_id' => $activeProduct->id, 'user_id' => $user->id]);
        Review::factory()->pending()->create(['product_id' => $activeProduct->id]);

        Page::factory()->create(['type' => PageType::Page, 'is_published' => true]);
        Page::factory()->policy()->unpublished()->create();

        BlogPost::factory()->create(['published_at' => now()->subDay()]);
        BlogPost::factory()->draft()->create();

        Menu::factory()->create(['handle' => 'main-menu']);
        HomeSection::factory()->create(['type' => HomeSectionType::Slideshow, 'is_visible' => true, 'position' => 0]);
        HomeSection::factory()->hidden()->create(['position' => 1]);
        Setting::factory()->create(['key' => 'brand']);

        $cart = Cart::factory()->create(['user_id' => $user->id]);
        $cartItem = CartItem::factory()->create([
            'cart_id' => $cart->id,
            'product_id' => $activeProduct->id,
            'variant_id' => $variant->id,
        ]);

        $order = Order::factory()->create(['user_id' => $user->id]);
        $orderItem = OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $activeProduct->id,
        ]);

        FormSubmission::factory()->create(['type' => FormType::Contact, 'handled_at' => null]);
        FormSubmission::factory()->handled()->create(['type' => FormType::Newsletter]);

        $this->assertCount(1, Product::active()->get());
        $this->assertCount(1, Product::published()->get());
        $this->assertNotSame($activeProduct->id, $draftProduct->id);
        $this->assertCount(1, Collection::published()->ordered()->get());
        $this->assertCount(1, Page::published()->ofType(PageType::Page)->get());
        $this->assertCount(1, BlogPost::published()->ordered()->get());
        $this->assertCount(1, Review::published()->get());
        $this->assertCount(1, HomeSection::active()->ordered()->get());
        $this->assertCount(1, FormSubmission::unhandled()->get());

        $this->assertTrue($image->product->is($activeProduct));
        $this->assertTrue($cartItem->cart->is($cart));
        $this->assertTrue($orderItem->order->is($order));
        $this->assertCount(1, $activeProduct->publishedReviews);
    }

    public function test_policies_enforce_role_permissions(): void
    {
        $catalogManager = User::factory()->create();
        $catalogManager->assignRole('catalog-manager');

        $contentEditor = User::factory()->create();
        $contentEditor->assignRole('content-editor');

        $customer = User::factory()->create();
        $customer->assignRole('customer');

        $superAdmin = User::factory()->create();
        $superAdmin->assignRole('super-admin');

        $product = Product::factory()->create();
        $collection = Collection::factory()->create();
        $review = Review::factory()->create(['product_id' => $product->id]);
        $page = Page::factory()->create();
        $blogPost = BlogPost::factory()->create();
        $menu = Menu::factory()->create();
        $setting = Setting::factory()->create();
        $section = HomeSection::factory()->create();

        $this->assertTrue($catalogManager->can('create', Product::class));
        $this->assertTrue($catalogManager->can('update', $collection));
        $this->assertTrue($catalogManager->can('update', $review));
        $this->assertFalse($catalogManager->can('create', Page::class));

        $this->assertTrue($contentEditor->can('create', Page::class));
        $this->assertTrue($contentEditor->can('update', $blogPost));
        $this->assertTrue($contentEditor->can('update', $menu));
        $this->assertTrue($contentEditor->can('update', $setting));
        $this->assertTrue($contentEditor->can('reorder', HomeSection::class));
        $this->assertTrue($contentEditor->can('update', $section));
        $this->assertFalse($contentEditor->can('create', Product::class));

        $this->assertFalse($customer->can('viewAny', Product::class));
        $this->assertFalse($customer->can('view', $page));

        $this->assertTrue($superAdmin->can('delete', $product));
        $this->assertTrue($superAdmin->can('update', $setting));
    }

    public function test_product_and_image_controllers_handle_crud_uploads_and_reorder(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin);

        $collection = Collection::factory()->create();

        $storeRequest = StoreProductRequest::create('/api/v1/admin/products', 'POST', [
            'handle' => 'ceramic-vase-01',
            'title' => ['en' => 'Ceramic Vase', 'ar' => 'مزهرية سيراميك'],
            'description' => ['en' => '<p>Handcrafted</p>', 'ar' => '<p>صنع يدوي</p>'],
            'price' => 15000,
            'stock' => 12,
            'status' => ProductStatus::Active->value,
            'tags' => ['decor'],
            'collection_ids' => [$collection->id],
        ]);
        $this->prepareValidatedRequest($storeRequest, $admin);

        $productController = new ProductController;
        $createdResponse = $productController->store($storeRequest);
        $this->assertSame(201, $createdResponse->getStatusCode());

        $product = Product::query()->where('handle', 'ceramic-vase-01')->firstOrFail();
        $this->assertCount(1, $product->collections);

        $updateRequest = UpdateProductRequest::create("/api/v1/admin/products/{$product->id}", 'PUT', [
            'price' => 18500,
            'title' => ['en' => 'Ceramic Vase Pro', 'ar' => 'مزهرية مطورة'],
        ]);
        $this->prepareValidatedRequest($updateRequest, $admin, ['product' => $product]);
        $productController->update($updateRequest, $product);
        $this->assertSame(18500, $product->fresh()->price);

        $imageController = new ProductImageController;
        $file1 = UploadedFile::fake()->image('vase-1.jpg', 800, 800);
        $file2 = UploadedFile::fake()->image('vase-2.webp', 800, 800);

        $imgReq1 = StoreProductImageRequest::create(
            "/api/v1/admin/products/{$product->id}/images",
            'POST',
            ['alt' => ['en' => 'Front', 'ar' => 'أمامي']],
            [],
            ['image' => $file1]
        );
        $this->prepareValidatedRequest($imgReq1, $admin, ['product' => $product]);
        $imgRes1 = $imageController->store($imgReq1, $product);
        $this->assertSame(201, $imgRes1->getStatusCode());

        $imgReq2 = StoreProductImageRequest::create(
            "/api/v1/admin/products/{$product->id}/images",
            'POST',
            [],
            [],
            ['image' => $file2]
        );
        $this->prepareValidatedRequest($imgReq2, $admin, ['product' => $product]);
        $imageController->store($imgReq2, $product);

        $images = $product->images()->ordered()->get();
        $this->assertCount(2, $images);
        Storage::disk('public')->assertExists($images[0]->path);
        Storage::disk('public')->assertExists($images[1]->path);

        $reorderReq = ReorderProductImagesRequest::create("/api/v1/admin/products/{$product->id}/images/reorder", 'PUT', [
            'ids' => [$images[1]->id, $images[0]->id],
        ]);
        $this->prepareValidatedRequest($reorderReq, $admin, ['product' => $product]);
        $imageController->reorder($reorderReq, $product);

        $reordered = $product->images()->ordered()->get();
        $this->assertSame($images[1]->id, $reordered[0]->id);
        $this->assertSame(0, $reordered[0]->position);

        $imageController->destroy($product, $images[0]);
        Storage::disk('public')->assertMissing($images[0]->path);
        $this->assertDatabaseMissing('product_images', ['id' => $images[0]->id]);

        $productController->destroy($product);
        $this->assertSoftDeleted('products', ['id' => $product->id]);
    }

    public function test_collection_review_content_menu_setting_and_home_section_controllers(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin);

        $p1 = Product::factory()->create();
        $p2 = Product::factory()->create();

        // Collection create + sync with positions
        $collectionController = new CollectionController;
        $colStoreReq = StoreCollectionRequest::create('/api/v1/admin/collections', 'POST', [
            'handle' => 'ramadan-2026',
            'title' => ['en' => 'Ramadan 2026', 'ar' => 'رمضان 2026'],
            'is_published' => true,
        ]);
        $this->prepareValidatedRequest($colStoreReq, $admin);
        $colStoreRes = $collectionController->store($colStoreReq);
        $this->assertSame(201, $colStoreRes->getStatusCode());

        $collection = Collection::query()->where('handle', 'ramadan-2026')->firstOrFail();

        $syncReq = SyncCollectionProductsRequest::create("/api/v1/admin/collections/{$collection->id}/products", 'PUT', [
            'products' => [
                ['id' => $p2->id, 'position' => 0],
                ['id' => $p1->id, 'position' => 1],
            ],
        ]);
        $this->prepareValidatedRequest($syncReq, $admin, ['collection' => $collection]);
        $collectionController->syncProducts($syncReq, $collection);

        $orderedProducts = $collection->products()->get();
        $this->assertSame([$p2->id, $p1->id], $orderedProducts->pluck('id')->all());

        // Clearing collection products with empty array works; omitting both keys fails
        $clearSyncReq = SyncCollectionProductsRequest::create("/api/v1/admin/collections/{$collection->id}/products", 'PUT', [
            'products' => [],
        ]);
        $this->prepareValidatedRequest($clearSyncReq, $admin, ['collection' => $collection]);
        $collectionController->syncProducts($clearSyncReq, $collection);
        $this->assertCount(0, $collection->products()->get());

        $emptySyncReq = SyncCollectionProductsRequest::create("/api/v1/admin/collections/{$collection->id}/products", 'PUT', []);
        $emptyValidator = Validator::make($emptySyncReq->all(), $emptySyncReq->rules());
        $emptyValidator->after($emptySyncReq->after());
        $this->assertTrue($emptyValidator->fails());

        // Re-attach for downstream checks
        $this->prepareValidatedRequest($syncReq, $admin, ['collection' => $collection]);
        $collectionController->syncProducts($syncReq, $collection);

        // Review moderation
        $review = Review::factory()->pending()->create(['product_id' => $p1->id]);
        $reviewController = new ReviewController;
        $revUpdateReq = UpdateReviewRequest::create("/api/v1/admin/reviews/{$review->id}", 'PATCH', [
            'is_published' => true,
        ]);
        $this->prepareValidatedRequest($revUpdateReq, $admin, ['review' => $review]);
        $reviewController->update($revUpdateReq, $review);
        $this->assertTrue($review->fresh()->is_published);

        // Page CRUD
        $pageController = new PageController;
        $pageReq = StorePageRequest::create('/api/v1/admin/pages', 'POST', [
            'type' => PageType::Policy->value,
            'handle' => 'shipping-policy',
            'title' => ['en' => 'Shipping Policy', 'ar' => 'سياسة الشحن'],
            'body' => ['en' => '<p>Ships in 2 days</p>', 'ar' => '<p>الشحن خلال يومين</p>'],
            'is_published' => true,
        ]);
        $this->prepareValidatedRequest($pageReq, $admin);
        $this->assertSame(201, $pageController->store($pageReq)->getStatusCode());
        $page = Page::query()->where('handle', 'shipping-policy')->firstOrFail();

        $pageUpdateReq = UpdatePageRequest::create("/api/v1/admin/pages/{$page->id}", 'PUT', [
            'title' => ['en' => 'Updated Shipping', 'ar' => 'تحديث الشحن'],
        ]);
        $this->prepareValidatedRequest($pageUpdateReq, $admin, ['page' => $page]);
        $pageController->update($pageUpdateReq, $page);
        $this->assertSame('Updated Shipping', $page->fresh()->translate('title', 'en'));

        // BlogPost CRUD
        $blogController = new BlogPostController;
        $blogReq = StoreBlogPostRequest::create('/api/v1/admin/blog-posts', 'POST', [
            'handle' => 'new-arrivals-story',
            'title' => ['en' => 'New Arrivals', 'ar' => 'وصل حديثاً'],
            'body' => ['en' => '<p>Details</p>', 'ar' => '<p>التفاصيل</p>'],
        ]);
        $this->prepareValidatedRequest($blogReq, $admin);
        $this->assertSame(201, $blogController->store($blogReq)->getStatusCode());
        $post = BlogPost::query()->where('handle', 'new-arrivals-story')->firstOrFail();

        $blogUpdateReq = UpdateBlogPostRequest::create("/api/v1/admin/blog-posts/{$post->id}", 'PUT', [
            'author' => 'Shaghaf Editorial',
        ]);
        $this->prepareValidatedRequest($blogUpdateReq, $admin, ['blog_post' => $post]);
        $blogController->update($blogUpdateReq, $post);
        $this->assertSame('Shaghaf Editorial', $post->fresh()->author);

        // Menu show/update
        Menu::factory()->create(['handle' => 'main-menu']);
        $menuController = new MenuController;
        $menuReq = UpdateMenuRequest::create('/api/v1/admin/menus/main-menu', 'PUT', [
            'items' => [
                ['title' => ['en' => 'Shop', 'ar' => 'تسوق'], 'url' => '/collections', 'children' => []],
            ],
        ]);
        $this->prepareValidatedRequest($menuReq, $admin, ['handle' => 'main-menu']);
        $menuController->update($menuReq, 'main-menu');
        $this->assertSame('/collections', Menu::query()->where('handle', 'main-menu')->firstOrFail()->items[0]['url']);

        // Setting show/update
        Setting::factory()->create(['key' => 'announcement']);
        $settingController = new SettingController;
        $settingReq = UpdateSettingRequest::create('/api/v1/admin/settings/announcement', 'PUT', [
            'value' => ['messages' => [['en' => 'Free delivery', 'ar' => 'توصيل مجاني']]],
        ]);
        $this->prepareValidatedRequest($settingReq, $admin, ['key' => 'announcement']);
        $settingController->update($settingReq, 'announcement');
        $this->assertSame(
            'Free delivery',
            Setting::query()->where('key', 'announcement')->firstOrFail()->value['messages'][0]['en']
        );

        // HomeSection update/reorder
        $sec1 = HomeSection::factory()->create(['position' => 0, 'is_visible' => true]);
        $sec2 = HomeSection::factory()->create(['position' => 1, 'is_visible' => true]);
        $homeController = new HomeSectionController;

        $homeUpdateReq = UpdateHomeSectionRequest::create("/api/v1/admin/home-sections/{$sec1->id}", 'PUT', [
            'is_visible' => false,
        ]);
        $this->prepareValidatedRequest($homeUpdateReq, $admin, ['home_section' => $sec1]);
        $homeController->update($homeUpdateReq, $sec1);
        $this->assertFalse($sec1->fresh()->is_visible);

        $homeReorderReq = ReorderHomeSectionsRequest::create('/api/v1/admin/home-sections/reorder', 'PUT', [
            'ids' => [$sec2->id, $sec1->id],
        ]);
        $this->prepareValidatedRequest($homeReorderReq, $admin);
        $homeController->reorder($homeReorderReq);
        $this->assertSame([$sec2->id, $sec1->id], HomeSection::query()->ordered()->pluck('id')->all());

        // Index calls work cleanly under strict mode
        $this->assertCount(1, $collectionController->index(Request::create('/api/v1/admin/collections')));
        $this->assertCount(1, $reviewController->index(Request::create('/api/v1/admin/reviews')));
        $this->assertCount(1, $pageController->index(Request::create('/api/v1/admin/pages')));
        $this->assertCount(1, $blogController->index(Request::create('/api/v1/admin/blog-posts')));
        $this->assertCount(1, $menuController->index());
        $this->assertCount(1, $settingController->index());
        $this->assertCount(2, $homeController->index());
    }

    /**
     * @param  array<string, mixed>  $routeParams
     */
    private function prepareValidatedRequest(FormRequest $request, User $user, array $routeParams = []): void
    {
        $request->setContainer($this->app);
        $request->setUserResolver(fn () => $user);

        $route = new Route(['POST', 'PUT', 'PATCH'], '/test', fn () => null);
        $route->bind($request);
        foreach ($routeParams as $key => $value) {
            $route->setParameter($key, $value);
        }
        $request->setRouteResolver(fn () => $route);

        $this->assertTrue($request->authorize(), 'Expected FormRequest::authorize() to pass for '.$request::class);

        $validator = Validator::make($request->all(), $request->rules());
        if (method_exists($request, 'after')) {
            $validator->after($request->after());
        }
        $this->assertFalse($validator->fails(), 'Validation failed for '.$request::class.': '.json_encode($validator->errors()->toArray()));
        $request->setValidator($validator);
    }
}
