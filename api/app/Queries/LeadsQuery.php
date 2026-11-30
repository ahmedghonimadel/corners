<?php

declare(strict_types=1);

namespace App\Queries;

use App\Enums\LeadStatus;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

final class LeadsQuery
{
    public const DEFAULT_PER_PAGE = 20;

    public const MAX_PER_PAGE = 100;

    /**
     * @param  array{
     *     search?: string|null,
     *     status?: string|null,
     *     source?: string|null,
     *     assignee?: string|null,
     *     overdue?: bool|int|string|null,
     *     sort?: string|null,
     *     per_page?: int|string|null
     * }  $filters
     */
    public static function paginate(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = self::baseQuery()
            ->visibleTo($user);

        $search = isset($filters['search']) ? trim((string) $filters['search']) : '';
        if ($search !== '') {
            $like = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search).'%';
            $query->where(static function (Builder $subQuery) use ($like): void {
                $subQuery->whereRaw("name LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("phone LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", [$like]);
            });
        }

        if (! empty($filters['status'])) {
            $statuses = array_values(array_filter(
                array_map('trim', explode(',', (string) $filters['status'])),
                static fn (string $value): bool => LeadStatus::tryFrom($value) !== null,
            ));

            if ($statuses !== []) {
                $query->whereIn('status', $statuses);
            }
        }

        if (! empty($filters['source'])) {
            $query->where('source', (string) $filters['source']);
        }

        if (! empty($filters['assignee'])) {
            $assigneeFilter = (string) $filters['assignee'];
            if ($assigneeFilter === 'me') {
                $query->where('assigned_to_id', $user->id);
            } elseif ($assigneeFilter === 'unassigned') {
                $query->whereNull('assigned_to_id');
            } elseif ($user->can('leads.assign') && ctype_digit($assigneeFilter) && (int) $assigneeFilter > 0) {
                $query->where('assigned_to_id', (int) $assigneeFilter);
            }
        }

        if (! empty($filters['overdue']) && filter_var($filters['overdue'], FILTER_VALIDATE_BOOLEAN)) {
            $query->whereNotIn('status', [LeadStatus::Won->value, LeadStatus::Lost->value])
                ->whereNotNull('next_follow_up_at')
                ->where('next_follow_up_at', '<', now());
        }

        $sort = isset($filters['sort']) ? (string) $filters['sort'] : '-created_at';
        match ($sort) {
            'next_follow_up' => $query
                ->orderByRaw('CASE WHEN next_follow_up_at IS NULL THEN 1 ELSE 0 END ASC')
                ->orderBy('next_follow_up_at', 'asc')
                ->orderByDesc('id'),
            '-estimated_value' => $query
                ->orderByRaw('CASE WHEN estimated_value IS NULL THEN 1 ELSE 0 END ASC')
                ->orderByDesc('estimated_value')
                ->orderByDesc('id'),
            default => $query->orderByDesc('created_at')->orderByDesc('id'),
        };

        $rawPerPage = $filters['per_page'] ?? null;
        $perPage = is_numeric($rawPerPage) && (int) $rawPerPage > 0
            ? min((int) $rawPerPage, self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        return $query->paginate($perPage)->withQueryString();
    }

    public static function findForResource(int $leadId, bool $withActivities = false): Lead
    {
        $query = self::baseQuery()->whereKey($leadId);

        if ($withActivities) {
            $query->with(['activities.user:id,name']);
        }

        return $query->firstOrFail();
    }

    /**
     * @return array<string, mixed>
     */
    public static function summary(User $user): array
    {
        $currency = (string) config('shop.currency', 'AED');
        $now = now();
        $nowStr = $now->toDateTimeString();
        $startOfDay = $now->copy()->startOfDay()->toDateTimeString();
        $endOfDay = $now->copy()->endOfDay()->toDateTimeString();
        $startOfMonth = $now->copy()->startOfMonth()->toDateTimeString();
        $endOfMonth = $now->copy()->endOfMonth()->toDateTimeString();

        $grouped = Lead::query()
            ->visibleTo($user)
            ->select('status')
            ->selectRaw('COUNT(*) as aggregate_count')
            ->selectRaw('COALESCE(SUM(estimated_value), 0) as aggregate_value')
            ->groupBy('status')
            ->get()
            ->keyBy(static fn (Lead $row): string => $row->status instanceof LeadStatus
                ? $row->status->value
                : (string) $row->status);

        $byStatus = [];
        foreach (LeadStatus::cases() as $status) {
            $row = $grouped->get($status->value);
            $byStatus[$status->value] = [
                'count' => $row !== null ? (int) $row->getAttribute('aggregate_count') : 0,
                'value' => [
                    'amount' => $row !== null ? (int) $row->getAttribute('aggregate_value') : 0,
                    'currency' => $currency,
                ],
            ];
        }

        $closedPlaceholders = "'".LeadStatus::Won->value."','".LeadStatus::Lost->value."'";
        $wonStatus = LeadStatus::Won->value;

        $metrics = Lead::query()
            ->visibleTo($user)
            ->selectRaw(
                "COALESCE(SUM(CASE WHEN status NOT IN ({$closedPlaceholders}) AND next_follow_up_at IS NOT NULL AND next_follow_up_at < ? THEN 1 ELSE 0 END), 0) as overdue_count",
                [$nowStr]
            )
            ->selectRaw(
                "COALESCE(SUM(CASE WHEN status NOT IN ({$closedPlaceholders}) AND next_follow_up_at >= ? AND next_follow_up_at <= ? THEN 1 ELSE 0 END), 0) as due_today_count",
                [$startOfDay, $endOfDay]
            )
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN status = ? AND updated_at >= ? AND updated_at <= ? THEN 1 ELSE 0 END), 0) as won_month_count',
                [$wonStatus, $startOfMonth, $endOfMonth]
            )
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN status = ? AND updated_at >= ? AND updated_at <= ? THEN COALESCE(estimated_value, 0) ELSE 0 END), 0) as won_month_value',
                [$wonStatus, $startOfMonth, $endOfMonth]
            )
            ->first();

        return [
            'by_status' => $byStatus,
            'overdue' => (int) ($metrics?->getAttribute('overdue_count') ?? 0),
            'due_today' => (int) ($metrics?->getAttribute('due_today_count') ?? 0),
            'won_this_month' => [
                'count' => (int) ($metrics?->getAttribute('won_month_count') ?? 0),
                'value' => [
                    'amount' => (int) ($metrics?->getAttribute('won_month_value') ?? 0),
                    'currency' => $currency,
                ],
            ],
        ];
    }

    private static function baseQuery(): Builder
    {
        return Lead::query()
            ->with([
                'assignee:id,name',
                'order:id,number',
            ])
            ->withCount('activities')
            ->withMax('activities as last_activity_at', 'created_at');
    }
}
