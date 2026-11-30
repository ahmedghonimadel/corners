<?php

declare(strict_types=1);

namespace App\Http\Controllers\Commerce;

use App\Actions\Forms\SubmitForm;
use App\Enums\FormType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Commerce\SubmitFormRequest;
use App\Http\Resources\Commerce\FormSubmissionResource;
use Illuminate\Http\JsonResponse;

class FormController extends Controller
{
    public function __invoke(SubmitFormRequest $request, string $type, SubmitForm $submitForm): JsonResponse
    {
        $formType = FormType::tryFrom($type);
        abort_if($formType === null, 404);

        $submission = $submitForm->handle($formType, $request->validated(), $request);

        return (new FormSubmissionResource($submission))
            ->additional(['message' => 'Thank you. Your submission has been received.'])
            ->response()
            ->setStatusCode(201);
    }
}
