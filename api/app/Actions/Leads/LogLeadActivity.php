<?php

declare(strict_types=1);

namespace App\Actions\Leads;

use App\Enums\LeadActivityType;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\User;
use Illuminate\Support\Facades\DB;

final class LogLeadActivity
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(User $actor, Lead $lead, array $data): LeadActivity
    {
        return DB::transaction(function () use ($actor, $lead, $data): LeadActivity {
            $lockedLead = Lead::query()
                ->whereKey($lead->id)
                ->lockForUpdate()
                ->firstOrFail();

            $activity = $lockedLead->activities()->create([
                'user_id' => $actor->id,
                'type' => LeadActivityType::from((string) $data['type']),
                'body' => (string) $data['body'],
                'meta' => null,
            ]);

            if (array_key_exists('next_follow_up_at', $data) && $data['next_follow_up_at'] !== null) {
                $lockedLead->update([
                    'next_follow_up_at' => $data['next_follow_up_at'],
                ]);
            }

            return $activity->load('user:id,name');
        });
    }
}
