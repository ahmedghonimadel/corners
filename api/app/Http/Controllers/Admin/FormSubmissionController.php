<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\FormType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Commerce\UpdateFormSubmissionRequest;
use App\Http\Resources\Commerce\AdminFormSubmissionResource;
use App\Models\FormSubmission;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class FormSubmissionController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', FormSubmission::class);

        $query = FormSubmission::query();

        if ($typeValue = $request->query('type')) {
            $type = FormType::tryFrom((string) $typeValue);
            if ($type !== null) {
                $query->where('type', $type);
            }
        }

        if ($request->has('handled') && $request->query('handled') !== '') {
            if ($request->boolean('handled')) {
                $query->whereNotNull('handled_at');
            } else {
                $query->whereNull('handled_at');
            }
        }

        if ($search = trim((string) ($request->query('q') ?? $request->query('search', '')))) {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($subQuery) use ($like): void {
                $subQuery->where('name', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('phone', 'like', $like);
            });
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return AdminFormSubmissionResource::collection($query->latest('id')->paginate($perPage));
    }

    public function show(FormSubmission $formSubmission): AdminFormSubmissionResource
    {
        Gate::authorize('view', $formSubmission);

        return new AdminFormSubmissionResource($formSubmission);
    }

    public function update(UpdateFormSubmissionRequest $request, FormSubmission $formSubmission): AdminFormSubmissionResource
    {
        Gate::authorize('update', $formSubmission);

        $handled = $request->has('handled') ? $request->boolean('handled') : true;

        $formSubmission->update([
            'handled_at' => $handled ? ($formSubmission->handled_at ?? now()) : null,
        ]);

        return new AdminFormSubmissionResource($formSubmission->fresh());
    }
}
