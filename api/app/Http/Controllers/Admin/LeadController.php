<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Leads\CreateLead;
use App\Actions\Leads\UpdateLead;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Sales\IndexLeadsRequest;
use App\Http\Requests\Admin\Sales\StoreLeadRequest;
use App\Http\Requests\Admin\Sales\UpdateLeadRequest;
use App\Http\Resources\Admin\Sales\LeadResource;
use App\Models\Lead;
use App\Queries\LeadsQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class LeadController extends Controller
{
    public function index(IndexLeadsRequest $request): AnonymousResourceCollection
    {
        $leads = LeadsQuery::paginate($request->user(), $request->validated());

        return LeadResource::collection($leads);
    }

    public function store(StoreLeadRequest $request, CreateLead $createLead): JsonResponse
    {
        $lead = $createLead->handle($request->user(), $request->validated());

        return (new LeadResource(LeadsQuery::findForResource($lead->id)))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Lead $lead): LeadResource
    {
        Gate::authorize('view', $lead);

        return new LeadResource(LeadsQuery::findForResource($lead->id, withActivities: true));
    }

    public function update(UpdateLeadRequest $request, Lead $lead, UpdateLead $updateLead): LeadResource
    {
        $updatedLead = $updateLead->handle($request->user(), $lead, $request->validated());

        return new LeadResource(LeadsQuery::findForResource($updatedLead->id, withActivities: true));
    }

    public function destroy(Lead $lead): Response
    {
        Gate::authorize('delete', $lead);

        // Free the form submission so it can be turned into a lead again.
        $lead->forceFill(['form_submission_id' => null])->save();
        $lead->delete();

        return response()->noContent();
    }
}
