<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateMenuRequest;
use App\Http\Resources\Admin\MenuResource;
use App\Models\Menu;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class MenuController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Menu::class);

        return MenuResource::collection(Menu::query()->orderBy('id')->get());
    }

    public function show(string $handle): MenuResource
    {
        $menu = $this->findMenu($handle);
        Gate::authorize('view', $menu);

        return new MenuResource($menu);
    }

    public function update(UpdateMenuRequest $request, string $handle): MenuResource
    {
        $menu = $this->findMenu($handle);
        Gate::authorize('update', $menu);

        $menu->update($request->validated());

        return new MenuResource($menu->fresh());
    }

    private function findMenu(string $handle): Menu
    {
        return Menu::query()
            ->where('handle', $handle)
            ->when(ctype_digit($handle), fn ($query) => $query->orWhere('id', (int) $handle))
            ->firstOrFail();
    }
}
