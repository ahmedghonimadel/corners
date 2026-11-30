<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Leads\LogLeadActivity;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Sales\StoreLeadActivityRequest;
use App\Http\Resources\Admin\Sales\LeadActivityResource;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;

class LeadActivityController extends Controller
{
    public function store(
        StoreLeadActivityRequest $request,
        Lead $lead,
        LogLeadActivity $logLeadActivity,
    ): JsonResponse {
        $activity = $logLeadActivity->handle($request->user(), $lead, $request->validated());

        return (new LeadActivityResource($activity))
            ->response()
            ->setStatusCode(201);
    }
}
