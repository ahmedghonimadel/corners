<?php

declare(strict_types=1);

namespace App\Actions\Cart;

use App\Enums\ProductStatus;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\User;
use App\Queries\ProductCardQuery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class ResolveCart
{
    public function handle(Request $request, bool $createIfMissing = false): Cart
    {
        $token = $this->extractValidToken($request);
        $user = $request->user('sanctum') ?? $request->user();

        if ($user instanceof User) {
            return $this->loadRelations($this->resolveForUser($user, $token, $createIfMissing));
        }

        return $this->loadRelations($this->resolveForGuest($token, $createIfMissing));
    }

    public function loadRelations(Cart $cart): Cart
    {
        if (! $cart->exists) {
            if (! $cart->relationLoaded('items')) {
                $cart->setRelation('items', collect());
            }

            return $cart;
        }

        $cart->load([
            'items' => fn ($query) => $query->orderBy('id'),
            'items.variant',
            'items.product' => fn ($relation) => ProductCardQuery::applyCardIncludes($relation->getQuery()),
        ]);

        return $cart;
    }

    private function resolveForUser(User $user, ?string $token, bool $createIfMissing): Cart
    {
        $userCart = Cart::query()->where('user_id', $user->id)->first();
        $guestCart = $token !== null
            ? Cart::query()->where('token', $token)->whereNull('user_id')->first()
            : null;

        if ($userCart !== null && $guestCart !== null && $guestCart->id !== $userCart->id) {
            return $this->mergeGuestCartIntoUserCart($guestCart, $userCart);
        }

        if ($userCart !== null) {
            return $userCart;
        }

        if ($guestCart !== null) {
            $guestCart->update(['user_id' => $user->id]);

            return $guestCart;
        }

        $newToken = $this->availableToken($token);

        if (! $createIfMissing) {
            return $this->ephemeralCart($newToken, $user->id);
        }

        return Cart::query()->create([
            'token' => $newToken,
            'user_id' => $user->id,
        ]);
    }

    private function resolveForGuest(?string $token, bool $createIfMissing): Cart
    {
        if ($token !== null) {
            $guestCart = Cart::query()
                ->where('token', $token)
                ->whereNull('user_id')
                ->first();

            if ($guestCart !== null) {
                return $guestCart;
            }
        }

        $newToken = $this->availableToken($token);

        if (! $createIfMissing) {
            return $this->ephemeralCart($newToken, null);
        }

        return Cart::query()->create([
            'token' => $newToken,
            'user_id' => null,
        ]);
    }

    private function mergeGuestCartIntoUserCart(Cart $guestCart, Cart $userCart): Cart
    {
        return DB::transaction(function () use ($guestCart, $userCart): Cart {
            $guestCart->load(['items.product', 'items.variant']);
            $userCart->load('items');

            foreach ($guestCart->items as $guestItem) {
                $product = $guestItem->product;
                if ($product === null || $product->status !== ProductStatus::Active) {
                    continue;
                }

                $availableStock = $guestItem->variant !== null
                    ? $guestItem->variant->stock
                    : $product->stock;

                if ($availableStock <= 0) {
                    continue;
                }

                /** @var CartItem|null $existing */
                $existing = $userCart->items->first(
                    fn (CartItem $item): bool => $item->product_id === $guestItem->product_id
                        && $item->variant_id === $guestItem->variant_id
                );

                if ($existing !== null) {
                    $mergedQuantity = min($existing->quantity + $guestItem->quantity, $availableStock);
                    $existing->update(['quantity' => $mergedQuantity]);
                } else {
                    $newItem = $userCart->items()->create([
                        'product_id' => $guestItem->product_id,
                        'variant_id' => $guestItem->variant_id,
                        'quantity' => min($guestItem->quantity, $availableStock),
                    ]);
                    $userCart->items->push($newItem);
                }
            }

            $guestCart->items()->delete();
            $guestCart->delete();

            return $userCart;
        });
    }

    private function extractValidToken(Request $request): ?string
    {
        $header = $request->header('X-Cart-Token');

        if (! is_string($header)) {
            return null;
        }

        $trimmed = trim($header);

        return Str::isUuid($trimmed) ? $trimmed : null;
    }

    private function availableToken(?string $preferredToken): string
    {
        if ($preferredToken !== null && ! Cart::query()->where('token', $preferredToken)->exists()) {
            return $preferredToken;
        }

        return (string) Str::uuid();
    }

    private function ephemeralCart(string $token, ?int $userId): Cart
    {
        $cart = new Cart([
            'token' => $token,
            'user_id' => $userId,
        ]);
        $cart->setRelation('items', collect());

        return $cart;
    }
}
