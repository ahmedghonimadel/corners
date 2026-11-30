<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use Database\Factories\LeadFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Lead extends Model
{
    /** @use HasFactory<LeadFactory> */
    use HasFactory, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'phone',
        'email',
        'source',
        'status',
        'interest',
        'estimated_value',
        'next_follow_up_at',
        'lost_reason',
        'assigned_to_id',
        'form_submission_id',
        'order_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source' => LeadSource::class,
            'status' => LeadStatus::class,
            'estimated_value' => 'integer',
            'next_follow_up_at' => 'datetime',
        ];
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_id');
    }

    public function formSubmission(): BelongsTo
    {
        return $this->belongsTo(FormSubmission::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(LeadActivity::class)
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->can('leads.assign')) {
            return $query;
        }

        return $query->where(static function (Builder $subQuery) use ($user): void {
            $subQuery->where('assigned_to_id', $user->id)
                ->orWhereNull('assigned_to_id');
        });
    }

    public function isOverdue(): bool
    {
        return $this->status !== null
            && ! $this->status->isClosed()
            && $this->next_follow_up_at !== null
            && $this->next_follow_up_at->isPast();
    }
}
