<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\BlogPostCardResource;
use App\Http\Resources\Storefront\BlogPostResource;
use App\Models\BlogPost;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BlogPostController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $rawPerPage = $request->query('per_page');
        $perPage = is_numeric($rawPerPage) && (int) $rawPerPage > 0
            ? min((int) $rawPerPage, 48)
            : 12;

        $posts = BlogPost::query()
            ->published()
            ->ordered()
            ->paginate($perPage)
            ->withQueryString();

        return BlogPostCardResource::collection($posts);
    }

    public function show(string $handle): BlogPostResource
    {
        $post = BlogPost::query()
            ->published()
            ->where('handle', $handle)
            ->firstOrFail();

        return new BlogPostResource($post);
    }
}
