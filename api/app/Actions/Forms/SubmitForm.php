<?php

declare(strict_types=1);

namespace App\Actions\Forms;

use App\Enums\FormType;
use App\Models\FormSubmission;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;

final class SubmitForm
{
    /**
     * @param  array<string, mixed>  $validated
     */
    public function handle(FormType $type, array $validated, Request $request): FormSubmission
    {
        $honeypot = $validated['website'] ?? null;
        if (is_string($honeypot) && trim($honeypot) !== '') {
            throw ValidationException::withMessages([
                'website' => ['Invalid form submission.'],
            ]);
        }

        $payload = is_array($validated['payload'] ?? null) ? $validated['payload'] : [];
        $extraFields = Arr::except($validated, ['name', 'email', 'phone', 'payload', 'website']);

        foreach ($extraFields as $key => $value) {
            if ($value !== null && $value !== '') {
                $payload[$key] ??= $value;
            }
        }

        return FormSubmission::query()->create([
            'type' => $type,
            'name' => $validated['name'] ?? null,
            'email' => $validated['email'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'payload' => $payload,
            'ip' => $request->ip(),
            'user_agent' => $this->truncateUserAgent($request->userAgent()),
        ]);
    }

    private function truncateUserAgent(?string $userAgent): ?string
    {
        if ($userAgent === null || $userAgent === '') {
            return null;
        }

        return mb_substr($userAgent, 0, 1000);
    }
}
