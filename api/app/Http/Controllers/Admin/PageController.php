<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\PageType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StorePageRequest;
use App\Http\Requests\Admin\UpdatePageRequest;
use App\Http\Resources\Admin\PageResource;
use App\Models\Page;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class PageController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Page::class);

        $query = Page::query();

        if ($typeValue = $request->query('type')) {
            $type = PageType::tryFrom((string) $typeValue);
            if ($type !== null) {
                $query->where('type', $type);
            }
        }

        if ($request->has('is_published')) {
            $query->where('is_published', $request->boolean('is_published'));
        }

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('handle', 'like', $like)
                    ->orWhere('title', 'like', $like);
            });
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return PageResource::collection($query->latest('id')->paginate($perPage));
    }

    public function store(StorePageRequest $request): JsonResponse
    {
        Gate::authorize('create', Page::class);

        $page = Page::create($request->validated());

        return (new PageResource($page))->response()->setStatusCode(201);
    }

    public function show(Page $page): PageResource
    {
        Gate::authorize('view', $page);

        return new PageResource($page);
    }

    public function update(UpdatePageRequest $request, Page $page): PageResource
    {
        Gate::authorize('update', $page);

        $page->update($request->validated());

        return new PageResource($page->fresh());
    }

    public function destroy(Page $page): Response
    {
        Gate::authorize('delete', $page);

        $page->delete();

        return response()->noContent();
    }
}
