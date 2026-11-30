<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateReviewRequest;
use App\Http\Resources\Admin\ReviewResource;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ReviewController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Review::class);

        $query = Review::query()->with('product');

        if ($request->has('is_published')) {
            $query->where('is_published', $request->boolean('is_published'));
        }

        if ($productId = $request->query('product_id')) {
            $query->where('product_id', (int) $productId);
        }

        if ($rating = $request->query('rating')) {
            $query->where('rating', (int) $rating);
        }

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('author_name', 'like', $like)
                    ->orWhere('title', 'like', $like)
                    ->orWhere('body', 'like', $like);
            });
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return ReviewResource::collection($query->latest('id')->paginate($perPage));
    }

    public function show(Review $review): ReviewResource
    {
        Gate::authorize('view', $review);

        return new ReviewResource($review->load('product'));
    }

    public function update(UpdateReviewRequest $request, Review $review): ReviewResource
    {
        Gate::authorize('update', $review);

        $review->update($request->validated());

        return new ReviewResource($review->fresh('product'));
    }

    public function destroy(Review $review): Response
    {
        Gate::authorize('delete', $review);

        $review->delete();

        return response()->noContent();
    }
}
