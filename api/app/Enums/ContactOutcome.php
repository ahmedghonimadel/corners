<?php

declare(strict_types=1);

namespace App\Enums;

enum ContactOutcome: string
{
    case Confirmed = 'confirmed';
    case NoAnswer = 'no_answer';
    case CallbackRequested = 'callback_requested';
    case WrongNumber = 'wrong_number';
    case Cancelled = 'cancelled';
}
