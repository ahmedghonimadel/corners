<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBlogPostRequest;
use App\Http\Requests\Admin\UpdateBlogPostRequest;
use App\Http\Resources\Admin\BlogPostResource;
use App\Models\BlogPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class BlogPostController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', BlogPost::class);

        $query = BlogPost::query();

        if ($request->has('published')) {
            if ($request->boolean('published')) {
                $query->published();
            } else {
                $query->where(function ($subQuery): void {
                    $subQuery->whereNull('published_at')
                        ->orWhere('published_at', '>', now());
                });
            }
        }

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('handle', 'like', $like)
                    ->orWhere('title', 'like', $like)
                    ->orWhere('author', 'like', $like);
            });
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return BlogPostResource::collection($query->ordered()->paginate($perPage));
    }

    public function store(StoreBlogPostRequest $request): JsonResponse
    {
        Gate::authorize('create', BlogPost::class);

        $blogPost = BlogPost::create($request->validated());

        return (new BlogPostResource($blogPost))->response()->setStatusCode(201);
    }

    public function show(BlogPost $blogPost): BlogPostResource
    {
        Gate::authorize('view', $blogPost);

        return new BlogPostResource($blogPost);
    }

    public function update(UpdateBlogPostRequest $request, BlogPost $blogPost): BlogPostResource
    {
        Gate::authorize('update', $blogPost);

        $blogPost->update($request->validated());

        return new BlogPostResource($blogPost->fresh());
    }

    public function destroy(BlogPost $blogPost): Response
    {
        Gate::authorize('delete', $blogPost);

        $blogPost->delete();

        return response()->noContent();
    }
}
