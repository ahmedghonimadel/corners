<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\MenuItemResource;
use App\Models\Menu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class MenuController extends Controller
{
    public function show(Request $request, string $handle): JsonResponse
    {
        $locale = app()->getLocale();

        /** @var list<array<string, mixed>> $items */
        $items = Cache::remember(
            "storefront:menu:{$handle}:{$locale}",
            now()->addMinutes(10),
            function () use ($handle, $request): array {
                $menu = Menu::query()->where('handle', $handle)->firstOrFail();

                return MenuItemResource::collection($menu->items ?? [])->resolve($request);
            }
        );

        return response()->json(['data' => $items]);
    }
}
