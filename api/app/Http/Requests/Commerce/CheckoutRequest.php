<?php

declare(strict_types=1);

namespace App\Http\Requests\Commerce;

use App\Enums\PaymentMethod;
use App\Rules\Honeypot;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckoutRequest extends FormRequest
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
        return [
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:32'],
            'payment_method' => ['nullable', 'string', Rule::in([PaymentMethod::Cod->value])],
            'shipping_address' => ['required', 'array', 'min:1'],
            'shipping_address.full_name' => ['required_without:shipping_address.name', 'string', 'max:120'],
            'shipping_address.name' => ['required_without:shipping_address.full_name', 'string', 'max:120'],
            'shipping_address.emirate' => ['nullable', 'string', 'max:120'],
            'shipping_address.city' => ['required', 'string', 'max:120'],
            'shipping_address.address_line1' => ['required_without:shipping_address.street', 'string', 'max:255'],
            'shipping_address.street' => ['required_without:shipping_address.address_line1', 'string', 'max:255'],
            'shipping_address.address_line2' => ['nullable', 'string', 'max:255'],
            'shipping_address.area' => ['nullable', 'string', 'max:120'],
            'shipping_address.country' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'website' => ['nullable', new Honeypot],
        ];
    }
}
