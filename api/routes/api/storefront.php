<?php

declare(strict_types=1);

use App\Http\Controllers\Storefront\BlogPostController;
use App\Http\Controllers\Storefront\CollectionController;
use App\Http\Controllers\Storefront\HomeController;
use App\Http\Controllers\Storefront\MenuController;
use App\Http\Controllers\Storefront\PageController;
use App\Http\Controllers\Storefront\ProductController;
use App\Http\Controllers\Storefront\ReviewController;
use App\Http\Controllers\Storefront\SearchController;
use App\Http\Controllers\Storefront\SettingController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:api')->group(function (): void {
    Route::get('settings', [SettingController::class, 'index'])->name('storefront.settings');
    Route::get('menus/{handle}', [MenuController::class, 'show'])->name('storefront.menus.show');
    Route::get('home', [HomeController::class, 'index'])->name('storefront.home');

    Route::get('collections', [CollectionController::class, 'index'])->name('storefront.collections.index');
    Route::get('collections/{handle}', [CollectionController::class, 'show'])->name('storefront.collections.show');

    Route::get('products/{handle}', [ProductController::class, 'show'])->name('storefront.products.show');
    Route::get('products/{handle}/reviews', [ReviewController::class, 'index'])->name('storefront.products.reviews.index');
    Route::post('products/{handle}/reviews', [ReviewController::class, 'store'])
        ->middleware('throttle:forms')
        ->name('storefront.products.reviews.store');

    Route::get('search', [SearchController::class, 'index'])->name('storefront.search');
    Route::get('search/suggest', [SearchController::class, 'suggest'])->name('storefront.search.suggest');

    Route::get('pages/{handle}', [PageController::class, 'showPage'])->name('storefront.pages.show');
    Route::get('policies/{handle}', [PageController::class, 'showPolicy'])->name('storefront.policies.show');

    Route::get('blogs/news/articles', [BlogPostController::class, 'index'])->name('storefront.blog.index');
    Route::get('blogs/news/articles/{handle}', [BlogPostController::class, 'show'])->name('storefront.blog.show');
});
