<?php

declare(strict_types=1);

namespace App\Http\Requests\Commerce;

use App\Enums\FormType;
use App\Rules\Honeypot;
use Illuminate\Foundation\Http\FormRequest;

class SubmitFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $type = FormType::tryFrom((string) $this->route('type'));
        abort_if($type === null, 404);

        $common = [
            'website' => ['nullable', new Honeypot],
            'payload' => ['nullable', 'array'],
        ];

        return match ($type) {
            FormType::Newsletter => [
                ...$common,
                'email' => ['required', 'email', 'max:255'],
                'name' => ['nullable', 'string', 'max:120'],
                'phone' => ['nullable', 'string', 'max:32'],
            ],
            FormType::Contact => [
                ...$common,
                'name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'email', 'max:255'],
                'phone' => ['nullable', 'string', 'max:32'],
                'message' => ['required_without:payload.message', 'string', 'max:5000'],
                'payload.message' => ['required_without:message', 'string', 'max:5000'],
            ],
            FormType::Complaint => [
                ...$common,
                'name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'email', 'max:255'],
                'phone' => ['nullable', 'string', 'max:32'],
                'order_number' => ['nullable', 'string', 'max:64'],
                'payload.order_number' => ['nullable', 'string', 'max:64'],
                'subject' => ['required_without:payload.subject', 'string', 'max:255'],
                'payload.subject' => ['required_without:subject', 'string', 'max:255'],
                'details' => ['required_without:payload.details', 'string', 'max:5000'],
                'payload.details' => ['required_without:details', 'string', 'max:5000'],
            ],
            FormType::Careers => [
                ...$common,
                'name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'email', 'max:255'],
                'phone' => ['nullable', 'string', 'max:32'],
                'role' => ['required_without:payload.role', 'string', 'max:255'],
                'payload.role' => ['required_without:role', 'string', 'max:255'],
                'linkedin' => ['nullable', 'url', 'max:500'],
                'payload.linkedin' => ['nullable', 'url', 'max:500'],
                'cover_note' => ['required_without:payload.cover_note', 'string', 'max:5000'],
                'payload.cover_note' => ['required_without:cover_note', 'string', 'max:5000'],
            ],
            FormType::Influencer => [
                ...$common,
                'name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'email', 'max:255'],
                'phone' => ['nullable', 'string', 'max:32'],
                'platform' => ['required_without:payload.platform', 'string', 'max:120'],
                'payload.platform' => ['required_without:platform', 'string', 'max:120'],
                'handle' => ['required_without:payload.handle', 'string', 'max:120'],
                'payload.handle' => ['required_without:handle', 'string', 'max:120'],
                'followers' => ['nullable', 'string', 'max:64'],
                'payload.followers' => ['nullable', 'string', 'max:64'],
                'proposal' => ['required_without:payload.proposal', 'string', 'max:5000'],
                'payload.proposal' => ['required_without:proposal', 'string', 'max:5000'],
            ],
        };
    }
}
