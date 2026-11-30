<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\AbandonedCartController;
use App\Http\Controllers\Admin\BlogPostController;
use App\Http\Controllers\Admin\CartFollowUpController;
use App\Http\Controllers\Admin\CollectionController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FormSubmissionController;
use App\Http\Controllers\Admin\HomeSectionController;
use App\Http\Controllers\Admin\LeadActivityController;
use App\Http\Controllers\Admin\LeadAssigneeController;
use App\Http\Controllers\Admin\LeadController;
use App\Http\Controllers\Admin\LeadFromSubmissionController;
use App\Http\Controllers\Admin\LeadSummaryController;
use App\Http\Controllers\Admin\MenuController;
use App\Http\Controllers\Admin\OrderConfirmationController;
use App\Http\Controllers\Admin\OrderContactAttemptController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\ProductImageController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('admin')->as('admin.')->group(function (): void {
    Route::get('dashboard', DashboardController::class)
        ->middleware('permission:dashboard.view')
        ->name('dashboard');

    // Products & product images
    Route::apiResource('products', ProductController::class)
        ->only(['index', 'show'])
        ->middleware('permission:products.view');
    Route::apiResource('products', ProductController::class)
        ->only(['store'])
        ->middleware('permission:products.create');
    Route::apiResource('products', ProductController::class)
        ->only(['update'])
        ->middleware('permission:products.update');
    Route::apiResource('products', ProductController::class)
        ->only(['destroy'])
        ->middleware('permission:products.delete');

    Route::middleware('permission:products.update')->group(function (): void {
        Route::post('products/{product}/images', [ProductImageController::class, 'store'])
            ->name('products.images.store');
        Route::put('products/{product}/images/reorder', [ProductImageController::class, 'reorder'])
            ->name('products.images.reorder');
        Route::delete('products/{product}/images/{image}', [ProductImageController::class, 'destroy'])
            ->name('products.images.destroy');
    });

    // Collections
    Route::apiResource('collections', CollectionController::class)
        ->only(['index', 'show'])
        ->middleware('permission:collections.view');
    Route::apiResource('collections', CollectionController::class)
        ->only(['store'])
        ->middleware('permission:collections.create');
    Route::apiResource('collections', CollectionController::class)
        ->only(['update'])
        ->middleware('permission:collections.update');
    Route::apiResource('collections', CollectionController::class)
        ->only(['destroy'])
        ->middleware('permission:collections.delete');
    Route::put('collections/{collection}/products', [CollectionController::class, 'syncProducts'])
        ->middleware('permission:collections.update')
        ->name('collections.products.sync');

    // Reviews
    Route::apiResource('reviews', ReviewController::class)
        ->only(['index', 'show', 'update', 'destroy'])
        ->middleware('permission:reviews.moderate');

    // Pages & policies
    Route::apiResource('pages', PageController::class)
        ->only(['index', 'show'])
        ->middleware('permission:pages.view');
    Route::apiResource('pages', PageController::class)
        ->only(['store'])
        ->middleware('permission:pages.create');
    Route::apiResource('pages', PageController::class)
        ->only(['update'])
        ->middleware('permission:pages.update');
    Route::apiResource('pages', PageController::class)
        ->only(['destroy'])
        ->middleware('permission:pages.delete');

    // Blog posts
    Route::apiResource('blog-posts', BlogPostController::class)
        ->only(['index', 'show'])
        ->middleware('permission:blog.view');
    Route::apiResource('blog-posts', BlogPostController::class)
        ->only(['store'])
        ->middleware('permission:blog.create');
    Route::apiResource('blog-posts', BlogPostController::class)
        ->only(['update'])
        ->middleware('permission:blog.update');
    Route::apiResource('blog-posts', BlogPostController::class)
        ->only(['destroy'])
        ->middleware('permission:blog.delete');

    // Menus
    Route::middleware('permission:menus.update')->group(function (): void {
        Route::get('menus', [MenuController::class, 'index'])->name('menus.index');
        Route::get('menus/{handle}', [MenuController::class, 'show'])->name('menus.show');
        Route::match(['put', 'patch'], 'menus/{handle}', [MenuController::class, 'update'])->name('menus.update');
    });

    // Settings
    Route::middleware('permission:settings.update')->group(function (): void {
        Route::get('settings', [SettingController::class, 'index'])->name('settings.index');
        Route::get('settings/{key}', [SettingController::class, 'show'])->name('settings.show');
        Route::match(['put', 'patch'], 'settings/{key}', [SettingController::class, 'update'])->name('settings.update');
    });

    // Home sections
    Route::middleware('permission:home.update')->group(function (): void {
        Route::get('home-sections', [HomeSectionController::class, 'index'])->name('home-sections.index');
        Route::put('home-sections/reorder', [HomeSectionController::class, 'reorder'])->name('home-sections.reorder');
        Route::match(['put', 'patch'], 'home-sections/{homeSection}', [HomeSectionController::class, 'update'])
            ->name('home-sections.update');
    });

    // Orders
    Route::apiResource('orders', OrderController::class)
        ->only(['index', 'show'])
        ->middleware('permission:orders.view');
    Route::apiResource('orders', OrderController::class)
        ->only(['update'])
        ->middleware('permission:orders.update');

    // Form submissions
    Route::apiResource('form-submissions', FormSubmissionController::class)
        ->only(['index', 'show'])
        ->middleware('permission:forms.view');
    Route::apiResource('form-submissions', FormSubmissionController::class)
        ->only(['update'])
        ->middleware('permission:forms.update');

    // Users, roles, permissions
    Route::apiResource('users', UserController::class)
        ->only(['index', 'show'])
        ->middleware('permission:users.view');
    Route::apiResource('users', UserController::class)
        ->only(['update'])
        ->middleware('permission:users.update');

    Route::apiResource('roles', RoleController::class)
        ->only(['index'])
        ->middleware('permission:roles.manage');
    Route::apiResource('roles', RoleController::class)
        ->only(['update'])
        ->middleware('permission:roles.manage');

    Route::get('permissions', [PermissionController::class, 'index'])
        ->middleware('permission:roles.manage')
        ->name('permissions.index');

    // Sales: abandoned carts (agent S1)
    Route::get('abandoned-carts', [AbandonedCartController::class, 'index'])
        ->middleware('permission:carts.view')
        ->name('abandoned-carts.index');
    Route::get('abandoned-carts/{cart}', [AbandonedCartController::class, 'show'])
        ->middleware('permission:carts.view')
        ->name('abandoned-carts.show');
    Route::post('abandoned-carts/{cart}/follow-ups', [CartFollowUpController::class, 'store'])
        ->middleware(['permission:carts.follow_up', 'throttle:60,1'])
        ->name('abandoned-carts.follow-ups.store');

    // Sales: cash-on-delivery confirmation queue (agent S2)
    Route::get('order-confirmations', [OrderConfirmationController::class, 'index'])
        ->middleware('permission:orders.confirm')
        ->name('order-confirmations.index');
    Route::post('orders/{order}/contact-attempts', [OrderContactAttemptController::class, 'store'])
        ->middleware(['permission:orders.confirm', 'throttle:60,1'])
        ->name('orders.contact-attempts.store');

    // Sales: leads pipeline (agents L1 API, L2 web)
    Route::get('leads/summary', LeadSummaryController::class)
        ->middleware('permission:leads.view')
        ->name('leads.summary');
    Route::get('lead-assignees', LeadAssigneeController::class)
        ->middleware('permission:leads.assign')
        ->name('lead-assignees.index');
    Route::apiResource('leads', LeadController::class)
        ->only(['index', 'show'])
        ->middleware('permission:leads.view');
    Route::apiResource('leads', LeadController::class)
        ->only(['store'])
        ->middleware('permission:leads.create');
    Route::apiResource('leads', LeadController::class)
        ->only(['update'])
        ->middleware('permission:leads.update');
    Route::apiResource('leads', LeadController::class)
        ->only(['destroy'])
        ->middleware('permission:leads.delete');
    Route::post('leads/{lead}/activities', [LeadActivityController::class, 'store'])
        ->middleware(['permission:leads.update', 'throttle:60,1'])
        ->name('leads.activities.store');
    Route::post('form-submissions/{formSubmission}/lead', LeadFromSubmissionController::class)
        ->middleware(['permission:leads.create', 'throttle:60,1'])
        ->name('form-submissions.lead.store');
});
