<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Enums\PageType;
use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\PageResource;
use App\Models\Page;

class PageController extends Controller
{
    public function showPage(string $handle): PageResource
    {
        $page = Page::query()
            ->published()
            ->ofType(PageType::Page)
            ->where('handle', $handle)
            ->firstOrFail();

        return new PageResource($page);
    }

    public function showPolicy(string $handle): PageResource
    {
        $policy = Page::query()
            ->published()
            ->ofType(PageType::Policy)
            ->where('handle', $handle)
            ->firstOrFail();

        return new PageResource($policy);
    }
}
