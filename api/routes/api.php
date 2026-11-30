<?php

use Illuminate\Support\Facades\Route;

/*
| Route files are split by owner (see docs/PLAN.md). Do not add routes here.
*/
Route::prefix('v1')->as('api.v1.')->group(function (): void {
    require __DIR__.'/api/auth.php';
    require __DIR__.'/api/storefront.php';
    require __DIR__.'/api/commerce.php';
    require __DIR__.'/api/admin.php';
});
