<?php

declare(strict_types=1);

namespace App\Enums;

enum FormType: string
{
    case Contact = 'contact';
    case Complaint = 'complaint';
    case Careers = 'careers';
    case Influencer = 'influencer';
    case Newsletter = 'newsletter';
}
