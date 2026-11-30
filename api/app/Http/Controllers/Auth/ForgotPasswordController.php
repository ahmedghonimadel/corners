<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class ForgotPasswordController extends Controller
{
    public function __invoke(ForgotPasswordRequest $request): JsonResponse
    {
        Password::broker()->sendResetLink([
            'email' => Str::lower(trim((string) $request->validated('email'))),
        ]);

        return response()->json([
            'message' => __('If an account exists for that email, a password reset link has been sent.'),
        ]);
    }
}
