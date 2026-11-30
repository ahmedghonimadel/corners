<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\FormSubmission;
use App\Models\User;

class FormSubmissionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('forms.view');
    }

    public function view(User $user, FormSubmission $formSubmission): bool
    {
        return $user->can('forms.view');
    }

    public function update(User $user, FormSubmission $formSubmission): bool
    {
        return $user->can('forms.update');
    }
}
