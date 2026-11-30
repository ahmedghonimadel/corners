<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Lead;
use App\Models\User;

class LeadPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('leads.view');
    }

    public function view(User $user, Lead $lead): bool
    {
        return $user->can('leads.view') && $this->isVisible($user, $lead);
    }

    public function create(User $user): bool
    {
        return $user->can('leads.create');
    }

    public function update(User $user, Lead $lead): bool
    {
        return $user->can('leads.update') && $this->isVisible($user, $lead);
    }

    public function delete(User $user, Lead $lead): bool
    {
        return $user->can('leads.delete') && $this->isVisible($user, $lead);
    }

    /**
     * Users with `leads.assign` may assign to anyone or unassign.
     * Users without `leads.assign` may only assign to themselves (on create or
     * when claiming an unassigned lead) or clear assignment on their own lead.
     */
    public function assignTo(User $user, ?Lead $lead, ?int $assigneeId): bool
    {
        if ($user->can('leads.assign')) {
            return true;
        }

        if ($lead !== null && ! $this->isVisible($user, $lead)) {
            return false;
        }

        if ($assigneeId === null) {
            return true;
        }

        return $assigneeId === (int) $user->id;
    }

    private function isVisible(User $user, Lead $lead): bool
    {
        if ($user->can('leads.assign')) {
            return true;
        }

        return $lead->assigned_to_id === null
            || (int) $lead->assigned_to_id === (int) $user->id;
    }
}
