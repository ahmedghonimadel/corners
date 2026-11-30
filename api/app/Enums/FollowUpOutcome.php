<?php

declare(strict_types=1);

namespace App\Enums;

enum FollowUpOutcome: string
{
    case Contacted = 'contacted';
    case NoAnswer = 'no_answer';
    case NotInterested = 'not_interested';
    case Converted = 'converted';
    case InvalidNumber = 'invalid_number';
}
