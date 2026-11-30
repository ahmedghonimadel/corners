<?php

declare(strict_types=1);

namespace App\Queries;

use App\Models\Cart;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

final class AbandonedCartsQuery
{
    public const DEFAULT_PER_PAGE = 15;

    public const MAX_PER_PAGE = 100;

    /**
     * @param  array{
     *     search?: string|null,
     *     status?: string|null,
     *     min_value?: int|string|null,
     *     per_page?: int|string|null
     * }  $filters
     */
    public static function paginate(array $filters = []): LengthAwarePaginator
    {
        $query = Cart::query()
            ->abandoned()
            ->select('carts.*')
            ->selectRaw('('.self::valueSubquerySql().') as computed_value')
            ->selectRaw('('.self::itemCountSubquerySql().') as computed_item_count')
            ->withCount('followUps')
            ->with([
                'user:id,name,email,phone',
                'latestFollowUp.user:id,name',
                'items' => static fn ($q) => $q->orderBy('id'),
                'items.product' => static fn ($q) => $q->select(['id', 'handle', 'title', 'price', 'deleted_at']),
                'items.product.images' => static fn ($q) => $q->orderBy('position')->orderBy('id'),
                'items.variant:id,product_id,title,price',
            ]);

        $search = isset($filters['search']) ? trim((string) $filters['search']) : '';
        if ($search !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->whereHas('user', static function (Builder $userQuery) use ($like): void {
                $userQuery->where('name', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('phone', 'like', $like);
            });
        }

        $status = isset($filters['status']) ? (string) $filters['status'] : 'all';
        if ($status === 'new') {
            $query->doesntHave('followUps');
        } elseif ($status === 'followed_up') {
            $query->has('followUps');
        }

        $minValueRaw = $filters['min_value'] ?? null;
        if ($minValueRaw !== null && $minValueRaw !== '' && is_numeric($minValueRaw)) {
            $minValue = max(0, (int) $minValueRaw);
            if ($minValue > 0) {
                $query->whereRaw('('.self::valueSubquerySql().') >= ?', [$minValue]);
            }
        }

        $query->orderByDesc('carts.updated_at')->orderByDesc('carts.id');

        $rawPerPage = $filters['per_page'] ?? null;
        $perPage = is_numeric($rawPerPage) && (int) $rawPerPage > 0
            ? min((int) $rawPerPage, self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        return $query->paginate($perPage)->withQueryString();
    }

    public static function loadForDetail(Cart $cart): Cart
    {
        $cart->loadCount('followUps');

        return $cart->load([
            'user:id,name,email,phone',
            'latestFollowUp.user:id,name',
            'followUps.user:id,name',
            'items' => static fn ($q) => $q->orderBy('id'),
            'items.product' => static fn ($q) => $q->select(['id', 'handle', 'title', 'price', 'deleted_at']),
            'items.product.images' => static fn ($q) => $q->orderBy('position')->orderBy('id'),
            'items.variant:id,product_id,title,price',
        ]);
    }

    private static function valueSubquerySql(): string
    {
        return 'SELECT COALESCE(SUM(cart_items.quantity * COALESCE(product_variants.price, products.price, 0)), 0) '
            .'FROM cart_items '
            .'INNER JOIN products ON products.id = cart_items.product_id AND products.deleted_at IS NULL '
            .'LEFT JOIN product_variants ON product_variants.id = cart_items.variant_id '
            .'WHERE cart_items.cart_id = carts.id';
    }

    private static function itemCountSubquerySql(): string
    {
        return 'SELECT COALESCE(SUM(cart_items.quantity), 0) '
            .'FROM cart_items '
            .'INNER JOIN products ON products.id = cart_items.product_id AND products.deleted_at IS NULL '
            .'WHERE cart_items.cart_id = carts.id';
    }
}
