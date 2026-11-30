<?php

declare(strict_types=1);

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Validates a spam-trap field that must stay empty for human submitters.
 *
 * Every public form sends a hidden `website` field that real users never
 * see or fill in; bots that auto-fill every input end up putting something
 * in it. Applying this rule rejects the submission with the same generic
 * validation error used everywhere else, so the response never hints that
 * the field is a trap rather than an ordinary one.
 */
final class Honeypot implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $isEmpty = $value === null || $value === '' || (is_string($value) && trim($value) === '');

        if (! $isEmpty) {
            $fail('The :attribute field format is invalid.');
        }
    }
}
