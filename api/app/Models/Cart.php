<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\CartFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Cart extends Model
{
    /** @use HasFactory<CartFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'token',
        'user_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function followUps(): HasMany
    {
        return $this->hasMany(CartFollowUp::class)->orderByDesc('created_at')->orderByDesc('id');
    }

    public function latestFollowUp(): HasOne
    {
        return $this->hasOne(CartFollowUp::class)->latestOfMany();
    }

    /**
     * Scope carts that have at least one item and were last updated more than N minutes ago.
     */
    public function scopeAbandoned(Builder $query, ?int $minutes = null): Builder
    {
        $thresholdMinutes = $minutes ?? (int) config('shop.abandoned_cart_minutes', 60);
        $cutoff = now()->subMinutes($thresholdMinutes);

        return $query
            ->where('carts.updated_at', '<', $cutoff)
            ->whereHas('items', static fn (Builder $itemQuery): Builder => $itemQuery->whereHas('product'));
    }

    /**
     * Determine whether this cart currently qualifies as abandoned.
     */
    public function isAbandoned(?int $minutes = null): bool
    {
        $thresholdMinutes = $minutes ?? (int) config('shop.abandoned_cart_minutes', 60);
        $cutoff = now()->subMinutes($thresholdMinutes);

        if ($this->updated_at === null || $this->updated_at->greaterThanOrEqualTo($cutoff)) {
            return false;
        }

        return $this->items()
            ->whereHas('product')
            ->exists();
    }
}
