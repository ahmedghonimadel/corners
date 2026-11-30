<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin\Sales;

use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\Lead;
use App\Models\User;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexLeadsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('viewAny', Lead::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $canAssign = $this->user()?->can('leads.assign') ?? false;

        return [
            'search' => ['nullable', 'string', 'max:100'],
            'status' => [
                'nullable',
                'string',
                static function (string $attribute, mixed $value, Closure $fail): void {
                    $parts = array_map('trim', explode(',', (string) $value));
                    foreach ($parts as $part) {
                        if ($part === '' || LeadStatus::tryFrom($part) === null) {
                            $fail('The selected status filter is invalid.');

                            return;
                        }
                    }
                },
            ],
            'source' => ['nullable', Rule::enum(LeadSource::class)],
            'assignee' => [
                'nullable',
                'string',
                static function (string $attribute, mixed $value, Closure $fail) use ($canAssign): void {
                    $stringValue = (string) $value;
                    if (in_array($stringValue, ['me', 'unassigned'], true)) {
                        return;
                    }

                    if (! ctype_digit($stringValue) || (int) $stringValue <= 0) {
                        $fail('The selected assignee filter is invalid.');

                        return;
                    }

                    // Validate assignee id against users only when caller holds leads.assign.
                    if ($canAssign && ! User::query()->whereKey((int) $stringValue)->exists()) {
                        $fail('The selected assignee does not exist.');
                    }
                },
            ],
            'overdue' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'string', Rule::in(['next_follow_up', '-created_at', '-estimated_value'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    protected function prepareForValidation(): void
    {
        LeadRequestValidation::normalizeStrings(
            $this,
            ['search', 'status', 'source', 'assignee', 'sort'],
            ['search', 'status', 'source', 'assignee', 'overdue', 'sort', 'per_page'],
        );
    }
}
