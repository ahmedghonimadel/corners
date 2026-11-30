<?php

declare(strict_types=1);

namespace App\Enums;

enum LeadSource: string
{
    case ContactForm = 'contact_form';
    case Whatsapp = 'whatsapp';
    case Instagram = 'instagram';
    case Phone = 'phone';
    case WalkIn = 'walk_in';
    case Referral = 'referral';
    case Other = 'other';
}
