<?php

declare(strict_types=1);

namespace App\Enums;

enum LeadActivityType: string
{
    case Note = 'note';
    case Call = 'call';
    case Whatsapp = 'whatsapp';
    case Email = 'email';
    case Meeting = 'meeting';
    case StatusChange = 'status_change';
    case Assignment = 'assignment';

    /**
     * Activity types that staff may post manually via the activities endpoint.
     *
     * @return list<self>
     */
    public static function clientCreatable(): array
    {
        return [
            self::Note,
            self::Call,
            self::Whatsapp,
            self::Email,
            self::Meeting,
        ];
    }
}
