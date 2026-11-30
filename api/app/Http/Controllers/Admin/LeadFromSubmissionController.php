<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Leads\CreateLeadFromSubmission;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Sales\StoreLeadFromSubmissionRequest;
use App\Http\Resources\Admin\Sales\LeadResource;
use App\Models\FormSubmission;
use App\Queries\LeadsQuery;
use Illuminate\Http\JsonResponse;

class LeadFromSubmissionController extends Controller
{
    public function __invoke(
        StoreLeadFromSubmissionRequest $request,
        FormSubmission $formSubmission,
        CreateLeadFromSubmission $createLeadFromSubmission,
    ): JsonResponse {
        $rawAssignee = $request->validated('assigned_to_id');
        $assignedToId = $rawAssignee !== null ? (int) $rawAssignee : null;

        $result = $createLeadFromSubmission->handle($request->user(), $formSubmission, $assignedToId);

        if (! $result['created']) {
            return response()->json([
                'message' => 'A lead already exists for this form submission.',
                'lead_id' => $result['lead']->id,
            ], 409);
        }

        return (new LeadResource(LeadsQuery::findForResource($result['lead']->id)))
            ->response()
            ->setStatusCode(201);
    }
}
