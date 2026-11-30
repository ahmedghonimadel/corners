<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Models\User;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

final class LeadRequestValidation
{
    public static function assigneeHasViewPermission(): Closure
    {
        return static function (string $attribute, mixed $value, Closure $fail): void {
            $assignee = User::query()->find((int) $value);
            if ($assignee === null || ! $assignee->can('leads.view')) {
                $fail('The selected assignee must have leads.view permission.');
            }
        };
    }

    /**
     * @param  list<string>  $nullableFields
     * @param  list<string>  $trimmedFields
     */
    public static function normalizeStrings(FormRequest $request, array $trimmedFields, array $nullableFields): void
    {
        $updates = [];

        foreach ($trimmedFields as $field) {
            if ($request->has($field) && is_string($request->input($field))) {
                $updates[$field] = trim($request->input($field));
            }
        }

        foreach ($nullableFields as $field) {
            if (! $request->has($field)) {
                continue;
            }

            $value = array_key_exists($field, $updates) ? $updates[$field] : $request->input($field);
            if ($value === '') {
                $updates[$field] = null;
            }
        }

        if ($updates !== []) {
            $request->merge($updates);
        }
    }

    public static function isPositiveDigitStringOrInt(mixed $value): bool
    {
        if (is_int($value)) {
            return $value > 0;
        }

        return is_string($value) && ctype_digit($value) && (int) $value > 0;
    }
}
