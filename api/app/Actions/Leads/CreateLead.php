<?php

declare(strict_types=1);

namespace App\Actions\Leads;

use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Support\Facades\DB;

final class CreateLead
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(User $actor, array $data): Lead
    {
        return DB::transaction(function () use ($actor, $data): Lead {
            $assignedToId = array_key_exists('assigned_to_id', $data) && $data['assigned_to_id'] !== null
                ? (int) $data['assigned_to_id']
                : null;

            if ($assignedToId === null && ! $actor->can('leads.assign')) {
                $assignedToId = $actor->id;
            }

            $lead = new Lead([
                'name' => (string) $data['name'],
                'phone' => $data['phone'] ?? null,
                'email' => $data['email'] ?? null,
                'source' => LeadSource::from((string) $data['source']),
                'status' => LeadStatus::New,
                'interest' => $data['interest'] ?? null,
                'estimated_value' => array_key_exists('estimated_value', $data) && $data['estimated_value'] !== null
                    ? (int) $data['estimated_value']
                    : null,
                'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
                'assigned_to_id' => $assignedToId,
            ]);
            $lead->created_by_id = $actor->id;
            $lead->save();

            return $lead;
        });
    }
}
