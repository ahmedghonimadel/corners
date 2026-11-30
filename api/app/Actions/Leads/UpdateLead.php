<?php

declare(strict_types=1);

namespace App\Actions\Leads;

use App\Enums\LeadActivityType;
use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\Lead;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

final class UpdateLead
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(User $actor, Lead $lead, array $data): Lead
    {
        return DB::transaction(function () use ($actor, $lead, $data): Lead {
            $lockedLead = Lead::query()
                ->whereKey($lead->id)
                ->lockForUpdate()
                ->firstOrFail();

            $oldStatus = $lockedLead->status;
            $oldAssigneeId = $lockedLead->assigned_to_id !== null ? (int) $lockedLead->assigned_to_id : null;

            $attributes = Arr::only($data, [
                'name',
                'phone',
                'email',
                'interest',
                'estimated_value',
                'next_follow_up_at',
                'lost_reason',
                'assigned_to_id',
            ]);

            if (array_key_exists('source', $data)) {
                $attributes['source'] = LeadSource::from((string) $data['source']);
            }

            if (array_key_exists('status', $data)) {
                $nextStatus = LeadStatus::from((string) $data['status']);
                $attributes['status'] = $nextStatus;

                if ($nextStatus !== LeadStatus::Lost && ! array_key_exists('lost_reason', $data)) {
                    $attributes['lost_reason'] = null;
                }

                // An order link only makes sense on a won lead.
                if ($nextStatus !== LeadStatus::Won) {
                    $attributes['order_id'] = null;
                }
            }

            if (array_key_exists('order_number', $data)) {
                $orderNumber = $data['order_number'];
                if ($orderNumber !== null && $orderNumber !== '') {
                    $order = Order::query()
                        ->where('number', (string) $orderNumber)
                        ->firstOrFail();
                    $attributes['order_id'] = $order->id;
                } else {
                    $attributes['order_id'] = null;
                }
            }

            if (array_key_exists('assigned_to_id', $attributes)) {
                $attributes['assigned_to_id'] = $attributes['assigned_to_id'] !== null
                    ? (int) $attributes['assigned_to_id']
                    : null;
            }

            $lockedLead->update($attributes);

            $newStatus = $lockedLead->status;
            $newAssigneeId = $lockedLead->assigned_to_id !== null ? (int) $lockedLead->assigned_to_id : null;

            if ($oldStatus !== $newStatus) {
                $lockedLead->activities()->create([
                    'user_id' => $actor->id,
                    'type' => LeadActivityType::StatusChange,
                    'body' => null,
                    'meta' => [
                        'from' => $oldStatus->value,
                        'to' => $newStatus->value,
                    ],
                ]);
            }

            if ($oldAssigneeId !== $newAssigneeId) {
                $fromName = $oldAssigneeId !== null
                    ? User::query()->whereKey($oldAssigneeId)->value('name')
                    : null;
                $toName = $newAssigneeId !== null
                    ? User::query()->whereKey($newAssigneeId)->value('name')
                    : null;

                $lockedLead->activities()->create([
                    'user_id' => $actor->id,
                    'type' => LeadActivityType::Assignment,
                    'body' => null,
                    'meta' => [
                        'from_name' => $fromName,
                        'to_name' => $toName,
                    ],
                ]);
            }

            return $lockedLead;
        });
    }
}
