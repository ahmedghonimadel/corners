<?php

declare(strict_types=1);

namespace App\Actions\Leads;

use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\FormSubmission;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Support\Facades\DB;

final class CreateLeadFromSubmission
{
    /**
     * Returns ['lead' => Lead, 'created' => bool]. When 'created' is false,
     * the submission already had a lead and callers should respond with 409.
     *
     * @return array{lead: Lead, created: bool}
     */
    public function handle(User $actor, FormSubmission $submission, ?int $assignedToId = null): array
    {
        return DB::transaction(function () use ($actor, $submission, $assignedToId): array {
            $lockedSubmission = FormSubmission::query()
                ->whereKey($submission->id)
                ->lockForUpdate()
                ->firstOrFail();

            $existing = Lead::query()
                ->where('form_submission_id', $lockedSubmission->id)
                ->first();

            if ($existing !== null) {
                return ['lead' => $existing, 'created' => false];
            }

            $effectiveAssigneeId = $assignedToId;
            if ($effectiveAssigneeId === null && ! $actor->can('leads.assign')) {
                $effectiveAssigneeId = $actor->id;
            }

            $lead = new Lead([
                'name' => $this->resolveName($lockedSubmission),
                'phone' => $lockedSubmission->phone,
                'email' => $lockedSubmission->email,
                'source' => LeadSource::ContactForm,
                'status' => LeadStatus::New,
                'interest' => $this->resolveInterest($lockedSubmission),
                'assigned_to_id' => $effectiveAssigneeId,
                'form_submission_id' => $lockedSubmission->id,
            ]);
            $lead->created_by_id = $actor->id;
            $lead->save();

            if ($lockedSubmission->handled_at === null) {
                $lockedSubmission->update([
                    'handled_at' => now(),
                ]);
            }

            return ['lead' => $lead, 'created' => true];
        });
    }

    private function resolveName(FormSubmission $submission): string
    {
        $candidate = trim((string) ($submission->name ?? ''));
        if ($candidate !== '') {
            return mb_substr($candidate, 0, 120);
        }

        $fallback = trim((string) ($submission->email ?? $submission->phone ?? ''));
        if ($fallback !== '') {
            return mb_substr($fallback, 0, 120);
        }

        return 'Form Submission #'.$submission->id;
    }

    private function resolveInterest(FormSubmission $submission): ?string
    {
        $payload = is_array($submission->payload) ? $submission->payload : [];

        $subject = isset($payload['subject']) && is_string($payload['subject'])
            ? trim($payload['subject'])
            : '';
        $message = isset($payload['message']) && is_string($payload['message'])
            ? trim($payload['message'])
            : '';

        $parts = array_values(array_filter([$subject, $message], static fn (string $part): bool => $part !== ''));
        if ($parts === []) {
            return null;
        }

        return mb_substr(implode(' — ', $parts), 0, 1000);
    }
}
