<?php

declare(strict_types=1);

use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\MeController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\Auth\UpdatePasswordController;
use App\Http\Controllers\Auth\UpdateProfileController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->as('auth.')->group(function (): void {
    Route::post('register', RegisterController::class)
        ->middleware('throttle:auth')
        ->name('register');

    Route::post('login', LoginController::class)
        ->middleware('throttle:auth')
        ->name('login');

    Route::post('forgot-password', ForgotPasswordController::class)
        ->middleware('throttle:auth')
        ->name('forgot-password');

    Route::post('reset-password', ResetPasswordController::class)
        ->middleware('throttle:auth')
        ->name('reset-password');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('logout', LogoutController::class)->name('logout');
        Route::get('me', MeController::class)->name('me');
        Route::put('profile', UpdateProfileController::class)->name('profile.update');
        Route::put('password', UpdatePasswordController::class)->name('password.update');
    });
});
