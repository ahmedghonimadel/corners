<?php

declare(strict_types=1);

use App\Http\Controllers\Commerce\AccountOrderController;
use App\Http\Controllers\Commerce\CartController;
use App\Http\Controllers\Commerce\CartItemController;
use App\Http\Controllers\Commerce\CheckoutController;
use App\Http\Controllers\Commerce\FormController;
use Illuminate\Support\Facades\Route;

Route::prefix('cart')->as('cart.')->group(function (): void {
    Route::get('/', [CartController::class, 'show'])->name('show');
    Route::delete('/', [CartController::class, 'destroy'])->name('destroy');
    Route::post('items', [CartItemController::class, 'store'])->name('items.store');
    Route::patch('items/{cartItem}', [CartItemController::class, 'update'])->name('items.update');
    Route::delete('items/{cartItem}', [CartItemController::class, 'destroy'])->name('items.destroy');
});

Route::post('checkout', CheckoutController::class)
    ->middleware('throttle:checkout')
    ->name('checkout');

Route::middleware('auth:sanctum')->prefix('account')->as('account.')->group(function (): void {
    Route::get('orders', [AccountOrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{order:number}', [AccountOrderController::class, 'show'])->name('orders.show');
});

Route::post('forms/{type}', FormController::class)
    ->middleware('throttle:forms')
    ->name('forms.submit');
