<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Requests\Storefront\StoreReviewRequest;
use App\Http\Resources\Storefront\ReviewResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ReviewController extends Controller
{
    public function index(Request $request, string $handle): AnonymousResourceCollection
    {
        $product = Product::query()->active()->where('handle', $handle)->firstOrFail();

        $rawPerPage = $request->query('per_page');
        $perPage = is_numeric($rawPerPage) && (int) $rawPerPage > 0
            ? min((int) $rawPerPage, 48)
            : 10;

        $reviews = $product->publishedReviews()
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return ReviewResource::collection($reviews);
    }

    public function store(StoreReviewRequest $request, string $handle): JsonResponse
    {
        $product = Product::query()->active()->where('handle', $handle)->firstOrFail();

        $validated = $request->validated();

        $review = $product->reviews()->create([
            'user_id' => $request->user()?->id,
            'author_name' => $validated['author_name'],
            'rating' => (int) $validated['rating'],
            'title' => $validated['title'] ?? null,
            'body' => $validated['body'],
            'is_published' => false,
        ]);

        return (new ReviewResource($review))
            ->response()
            ->setStatusCode(201);
    }
}
